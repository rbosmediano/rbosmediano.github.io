/* Wolf Valley — bots: decisiones de los jugadores controlados por la
   aplicación. Usan las reglas del motor (engine.js) y devuelven la
   misma clase de acciones que un jugador humano; el anfitrión las
   valida igual. Solo usan su información privada (su mano de
   pruebas, su historia de Vidente) y la pública. Cargable desde
   Node para tests y simulaciones de equilibrio. */
(function (global) {
  "use strict";
  var engine = (typeof module !== "undefined" && module.exports)
    ? require("./engine.js")
    : global.Lobo.engine;
  var config = (typeof module !== "undefined" && module.exports)
    ? require("./config.js")
    : global.Lobo.config;

  function pick(rng, arr) {
    return arr.length ? arr[Math.floor(rng() * arr.length)] : null;
  }
  function weighted(rng, pairs) {
    var total = pairs.reduce(function (sum, p) { return sum + p[1]; }, 0);
    var roll = rng() * total;
    for (var i = 0; i < pairs.length; i++) {
      roll -= pairs[i][1];
      if (roll <= 0) return pairs[i][0];
    }
    return pairs[pairs.length - 1][0];
  }

  /* Sospecha con lógica pública y privada propia: cuántas personas
     sospechan de cada tarjeta, señalado de últimas palabras, mis
     pruebas y lo que vio la Vidente. Los lobos bot desvían la
     sospecha lejos de la manada. */
  function suspectScore(state, me, p, rng) {
    var score = rng() * 2;
    /* Faroles sin pistas: las sospechas de los demás no se ven,
       tampoco para los bots. */
    var totals = engine.suspicionsHidden(state)
      ? {} : engine.suspicionCounts(state);
    score += (totals[p.id] || 0) * 1.1;
    if (state.finalAccusation &&
        state.finalAccusation.targetId === p.id &&
        state.finalAccusation.day === state.nightNumber) score += 3;
    /* Un fantasma no sabe quién es quién: ni sus pruebas de cuando
       vivía, ni su historia de Vidente, ni la manada cuentan. Solo
       lo público, como cualquier muerto de la mesa. */
    if (!me.alive) return score;
    (state.evidence[me.id] || []).forEach(function (card) {
      var effect = card.effect || {};
      /* Las pistas de zona no señalan a nadie para un bot: la
         casa de cada uno es secreta y solo conoce la suya, como
         un jugador humano. Solo cuentan las que nombran. */
      if (effect.kind === "playerPlus" && effect.targetId === p.id) score += 2.5;
      if (effect.kind === "pairPlus" &&
          (effect.targetIds || []).indexOf(p.id) >= 0) score += 2;
      if (effect.kind === "playerMinus" && effect.targetId === p.id) score -= 2;
    });
    if (me.role === "vidente") {
      me.seerHistory.forEach(function (h) {
        if (h.targetId === p.id && h.isWolf) score += 12;
        if (h.targetId === p.id && h.isWolf === false) score -= 6;
      });
    }
    if (me.role === "lobo" && p.role === "lobo") score -= 20;
    return score;
  }
  function mostSuspected(state, me, options, rng) {
    var best = null, bestScore = -Infinity;
    options.forEach(function (p) {
      var score = suspectScore(state, me, p, rng);
      if (score > bestScore) { bestScore = score; best = p; }
    });
    return best;
  }
  function leastSuspected(state, me, options, rng) {
    var best = null, bestScore = Infinity;
    options.forEach(function (p) {
      var score = suspectScore(state, me, p, rng);
      if (score < bestScore) { bestScore = score; best = p; }
    });
    return best;
  }
  /* Elegir entre los más sospechosos sin ir siempre al mismo:
     ordena por sospecha y sortea con peso entre los tres
     primeros. Lo usa la Vidente para no mirar a ciegas. */
  function suspectedPick(state, me, options, rng) {
    if (!options.length) return null;
    var scored = options.map(function (p) {
      return { p: p, score: suspectScore(state, me, p, rng) };
    }).sort(function (a, b) { return b.score - a.score; });
    var top = scored.slice(0, Math.min(3, scored.length));
    return weighted(rng, top.map(function (entry, i) {
      return [entry.p, [5, 3, 2][i] || 1];
    }));
  }
  /* A quién protegería un Protector con criterio: a quien los
     lobos querrían cazar, alguien de quien nadie sospecha.
     Sorteo con peso entre los tres menos sospechosos. */
  function guardPick(state, me, options, rng) {
    if (!options.length) return null;
    var scored = options.map(function (p) {
      return { p: p, score: suspectScore(state, me, p, rng) };
    }).sort(function (a, b) { return a.score - b.score; });
    var top = scored.slice(0, Math.min(3, scored.length));
    return weighted(rng, top.map(function (entry, i) {
      return [entry.p, [5, 3, 2][i] || 1];
    }));
  }

  /* Cupido bot elige dos enamorados al azar entre los vivos
     (puede salir él mismo). El enamorado bot sabe quién es su
     pareja y no vota ni caza contra ella si puede evitarlo:
     se filtra de las opciones solo si queda alternativa. */
  function twoLovers(state, rng) {
    var alive = engine.alivePlayers(state).slice();
    var a = pick(rng, alive);
    var rest = alive.filter(function (p) { return p.id !== a.id; });
    var b = pick(rng, rest);
    return a && b ? [a.id, b.id] : null;
  }
  function avoidPartner(state, me, options) {
    var partnerId = engine.loverOf(state, me.id);
    if (!partnerId || !me.alive) return options;
    var filtered = options.filter(function (p) {
      return p.id !== partnerId;
    });
    return filtered.length ? filtered : options;
  }

  /* Fantasma bot de día: un susurro por ronda, a una persona viva,
     mientras el pueblo debate o acusa. Elige con lo público (ver
     suspectScore) y nunca da el listo ni bloquea una fase. */
  function ghostWhisper(state, me, rng) {
    if (me.alive || me.silenced) return null;
    if (state.phase !== "debate" && state.phase !== "acusacion")
      return null;
    if (state.whispersUsed[me.id] === state.nightNumber) return null;
    var alive = engine.alivePlayers(state);
    if (!alive.length) return null;
    var target = mostSuspected(state, me, alive, rng);
    return target ? { kind: "whisper", target: target.id,
                      phrase: pick(rng, config.WHISPERS) } : null;
  }

  function publicPlace(rng) {
    return pick(rng, config.PUBLIC_PLACES).id;
  }
  /* Destino nocturno: el pueblo sale a hacer tareas; a veces duerme
     en casa, seguro pero sin sumar. Los lobos NO duermen en casa:
     siempre salen a un lugar a cazar o fingir tarea; la manada
     tiende a converger para tener presa, como hablando en la mesa. */
  function chooseDestination(state, me, rng) {
    /* El fantasma elige un lugar público para su tarea difícil. */
    if (!me.alive) return publicPlace(rng);
    if (me.role === "lobo") {
      /* Sin lugar determinista: nada de converger siempre al
         sitio que toca por número de noche (se aprendía en dos
         partidas). La manada se ve los destinos en directo, así
         que un lobo puede seguir a un compañero que ya eligió
         —coordinación visible entre lobos, como en la mesa— o
         salir a un lugar al azar. Nunca mira destinos ajenos a
         la manada: no los conoce. */
      var night = state.night;
      var mates = engine.alivePlayers(state).filter(function (p) {
        return p.role === "lobo" && p.id !== me.id;
      });
      var matePlaces = mates.map(function (p) {
        return night && night.destinations
          ? night.destinations[p.id] : null;
      }).filter(function (place) {
        return place && place !== "casa";
      });
      if (matePlaces.length && rng() < 0.55)
        return pick(rng, matePlaces);
      return publicPlace(rng);
    }
    return rng() < 0.72 ? publicPlace(rng) : "casa";
  }

  /* Probabilidades de acierto de los minijuegos bot de tarea:
     la misma sea cual sea el minijuego que toque (las diez
     mecánicas están calibradas a la misma exigencia). La
     caza no tiene una fija: depende de la situación (testigos en
     el lugar y estilo), con la probabilidad equivalente del
     modelo compartido (config.huntDifficulty). */
  /* La tarea difícil del fantasma se completa mucho menos: su
     objetivo es claramente mayor que el de los vivos. */
  var MINIGAME_SKILL = { dormir: 0.95, tarea: 0.82, fantasma: 0.45 };

  function botDecision(state, botId, rng) {
    rng = rng || Math.random;
    var me = engine.playerById(state, botId);
    if (!me) return null;
    var alive = engine.alivePlayers(state);
    var others = alive.filter(function (p) { return p.id !== botId; });

    if (state.phase === "intro") return null; /* a escuchar */
    if (state.phase === "reveal")
      return state.ready[botId] ? null : { kind: "ready" };

    /* Puerta «Listo»: los bots vivos dan el listo solos; el
       fantasma no tapa el listo de nadie y puede susurrar. */
    if (state.gate) {
      if (!me.alive) return ghostWhisper(state, me, rng);
      return state.gate.required.indexOf(botId) >= 0 &&
        !state.gate.ready[botId] ? { kind: "gateReady" } : null;
    }

    /* --- Noche del mapa --- */
    if (state.phase === "night" && state.settings.valleVivo) {
      var night = state.night;
      if (night.round === 3) {
        if (!me.alive || me.role !== "lobo") return null;
        if (night.victimConfirmed[botId]) return null;
        if (night.victimVotes[botId]) return { kind: "victimConfirm" };
        var victimOptions = (night.victimOptions || []).map(function (a) {
          return engine.playerById(state, a.targetId);
        }).filter(Boolean);
        if (!victimOptions.length) return null;
        var chosenPrey = leastSuspected(state, me,
          avoidPartner(state, me, victimOptions), rng);
        return chosenPrey ? { kind: "victimVote", target: chosenPrey.id }
          : null;
      }
      var confirmed = night.round === 1 ? night.confirmed[botId]
        : night.confirmedGame[botId];
      if (confirmed) return null;
      if (night.round === 2) {
        var dest = night.destinations[botId] || "casa";
        if (me.alive && me.role === "lobo") {
          /* El lobo enamorado no caza a su pareja: si solo está
             ella en su lugar, finge la tarea. */
          var pool = avoidPartner(state, me,
            engine.huntTargetsFor(state, me));
          if (pool.length === 1 &&
              pool[0].id === engine.loverOf(state, me.id)) pool = [];
          if (pool.length) {
            /* Presa: quien menos sospecha levanta, como un lobo de
               verdad; estilo con coste, como un humano. */
            var preyBot = leastSuspected(state, me, pool, rng);
            var styleBot = weighted(rng, [
              ["sigilosa", 0.45], ["enganosa", 0.3], ["brutal", 0.25]
            ]);
            var difficulty = engine.huntDifficultyFor(
              state, me, preyBot.id, styleBot);
            var huntOk = rng() < difficulty.botChance;
            return { kind: "minigame", hunt: true,
                     target: preyBot.id, option: styleBot,
                     success: huntOk, score: huntOk ? 1 : 0 };
          }
          /* Sin presa en su lugar: finge la tarea. */
          var fakeOk = rng() < MINIGAME_SKILL.tarea;
          return { kind: "minigame", hunt: false,
                   success: fakeOk, score: fakeOk ? 1 : 0 };
        }
        if (!me.alive) {
          /* Tarea difícil del fantasma: si la completa suma 1
             siendo del pueblo y resta 1 siendo lobo. Menor
             probabilidad que los vivos por el objetivo mayor. */
          var ghostOk = rng() < MINIGAME_SKILL.fantasma;
          return { kind: "minigame", hunt: false, success: ghostOk,
                   score: ghostOk ? 1 : 0 };
        }
        var kindBot = dest === "casa" ? "dormir" : "tarea";
        var okBot = rng() < MINIGAME_SKILL[kindBot];
        return { kind: "minigame", hunt: false, success: okBot,
                 score: okBot ? 1 : 0 };
      }
      if (night.round === 1) {
        var destination = chooseDestination(state, me, rng);
        if (!me.alive) {
          /* Mismo mapa que los vivos: un lugar público para su
             tarea difícil. Confirmar no bloquea a nadie. */
          return { kind: "nightMove", destination: destination,
                   option: "espera", target: null };
        }
        if (me.role === "lobo") {
          /* En el mapa elige dónde ir y vota el sabotaje; la presa
             dependerá de quién vaya a ese lugar. */
          var sabotageBot = engine.sabotageAvailable(state) && rng() < 0.7
            ? weighted(rng, [["faroles", 0.45], ["mercado", 0.25],
                             ["campana", 0.3]])
            : null;
          return { kind: "nightMove", destination: destination,
                   option: "sigilosa", target: null,
                   sabotage: sabotageBot };
        }
        if (me.role === "vidente") {
          /* Con criterio: mira a quien más sospecha levanta y
             aún no conoce. La identidad manda; el rastro solo
             dice dónde estuvo alguien y casi nunca compensa. */
          var checked = {};
          me.seerHistory.forEach(function (h) {
            if (h.type === "identidad") checked[h.targetId] = true;
          });
          var unknown = others.filter(function (p) { return !checked[p.id]; });
          var seen = suspectedPick(state, me,
            unknown.length ? unknown : others, rng);
          return { kind: "nightMove", destination: destination,
                   option: "identidad", target: seen ? seen.id : null };
        }
        if (me.role === "protector") {
          /* Solo personas, él incluido, máximo 3 en la partida.
             Guarda a quien los lobos querrían cazar (de quien
             nadie sospecha) y solo se reserva la protección la
             primera noche alguna vez, para cuando queden pocos. */
          if (me.protectorUses >= config.PROTECTOR_MAX_USES ||
              (state.nightNumber === 1 && rng() < 0.25)) {
            return { kind: "nightMove", destination: destination,
                     option: "persona", target: null };
          }
          var guardOptions = alive.filter(function (p) {
            return p.id !== me.protectorLastPerson;
          });
          var guard = guardPick(state, me, guardOptions, rng);
          return { kind: "nightMove", destination: destination,
                   option: "persona", target: guard ? guard.id : null };
        }
        if (me.role === "bruja") {
          /* Veneno con criterio: solo si alguien levanta mucha
             sospecha de verdad (marcas del pueblo y sus pistas),
             no por azar la segunda noche. */
          var poison = null;
          if (me.potions.death && state.nightNumber >= 2) {
            var cand = mostSuspected(state, me,
              avoidPartner(state, me, others), rng);
            if (cand && suspectScore(state, me, cand, rng) >= 4.5 &&
                rng() < 0.8)
              poison = cand.id;
          }
          /* Decide antes de la caza si salvaría si atacan a
             alguien: casi siempre sí, la presa de los lobos es
             del pueblo. Solo duda si le queda media partida. */
          return { kind: "nightMove", destination: destination,
                   option: poison ? "veneno" : "guardar", target: poison,
                   saveIfAttacked: !!(me.potions.life && rng() < 0.85) };
        }
        if (me.role === "cupido" && state.nightNumber === 1 &&
            !state.lovers) {
          var loversBot = twoLovers(state, rng);
          if (loversBot) return { kind: "cupid", targets: loversBot };
        }
        /* Aldeano/Cazador/Cupido: destino y tarea, sin vigilar. */
        return { kind: "nightMove", destination: destination,
                 target: null };
      }
      return null;
    }

    /* --- Noche clásica --- */
    if (state.phase === "night") {
      if (!me.alive) return null; /* clásico: el fantasma espera */
      var role = engine.currentStepRole(state);
      if (!me.alive || me.role !== role) return null;
      if (role === "cupido") {
        var loversClassic = twoLovers(state, rng);
        return loversClassic
          ? { kind: "cupid", targets: loversClassic } : null;
      }
      if (role === "protector") {
        if (me.protectorUses >= config.PROTECTOR_MAX_USES ||
            (state.nightNumber === 1 && rng() < 0.25))
          return { kind: "protect", target: null };
        var options = alive.filter(function (p) { return p.id !== me.protectorLast; });
        var t = guardPick(state, me, options, rng);
        return { kind: "protect", target: t ? t.id : null };
      }
      if (role === "lobo") {
        if (state.night.wolfVotes[botId])
          return state.night.wolfConfirmed[botId]
            ? null : { kind: "wolfConfirm" };
        var preyClassic = avoidPartner(state, me,
          alive.filter(function (p) { return p.role !== "lobo"; }));
        if (!preyClassic.length) return null;
        /* Sin presa determinista por número de noche: sigue el
           voto de un compañero si ya votó (la manada se ve) o
           caza a quien menos sospecha levanta, como un lobo de
           verdad. */
        var mateVote = null;
        alive.forEach(function (p) {
          if (p.role === "lobo" && p.id !== botId &&
              state.night.wolfVotes[p.id])
            mateVote = state.night.wolfVotes[p.id];
        });
        var matePrey = preyClassic.filter(function (p) {
          return p.id === mateVote;
        })[0];
        var chosenClassic = matePrey && rng() < 0.8
          ? matePrey : guardPick(state, me, preyClassic, rng);
        return { kind: "wolfVote", target: chosenClassic.id };
      }
      if (role === "vidente") {
        if (state.night.seerTarget) return { kind: "seerDone" };
        var checkedClassic = {};
        me.seerHistory.forEach(function (h) { checkedClassic[h.targetId] = true; });
        var unknownClassic = others.filter(function (p) {
          return !checkedClassic[p.id];
        });
        var seenClassic = suspectedPick(state, me,
          unknownClassic.length ? unknownClassic : others, rng);
        return seenClassic ? { kind: "seer", target: seenClassic.id }
          : { kind: "seerDone" };
      }
      if (role === "bruja") {
        /* Salva a la presa salvo que sea de quien más sospecha
           todo el pueblo: entonces quizá los lobos le hacen un
           favor. Veneno solo con sospecha fuerte, como en el mapa. */
        var victimPlayer = state.night.wolfVictim
          ? engine.playerById(state, state.night.wolfVictim) : null;
        var save = !!(victimPlayer && me.potions.life &&
          (suspectScore(state, me, victimPlayer, rng) < 4.5 ||
           rng() < 0.35));
        var poisonClassic = null;
        if (me.potions.death && state.nightNumber >= 2) {
          var candClassic = mostSuspected(state, me,
            avoidPartner(state, me, others.filter(function (p) {
              return p.id !== state.night.wolfVictim;
            })), rng);
          if (candClassic &&
              suspectScore(state, me, candClassic, rng) >= 4.5 &&
              rng() < 0.8)
            poisonClassic = candClassic.id;
        }
        return { kind: "witch", save: save, poison: poisonClassic };
      }
      return null;
    }

    /* --- Investigación diurna: pista personal o autopsia ---
       Solo con pistas; sin pistas no hay esta fase. */
    if (state.phase === "investigate" && engine.cluesOn(state)) {
      if (!me.alive) return null; /* sin pista para el fantasma */
      if (state.investigation.confirmed[botId]) return null;
      var sealed = state.players.filter(function (p) {
        return !p.alive && p.sealed;
      });
      var choice = "pista";
      if (sealed.length && me.role !== "lobo") {
        /* En la mesa el pueblo se coordina hablando: dos
           voluntarios hacen la autopsia y el resto recoge su
           pista. El voluntariado se decide por el orden público
           de la mesa, sin saber quién es del pueblo: si un lobo
           ocupa uno de los dos primeros sitios, esa autopsia
           puede no hacerse, como pasaría de verdad. */
        var mySeatIndex = alive.map(function (p) { return p.id; })
          .indexOf(botId);
        if (mySeatIndex >= 0 && mySeatIndex < 2 && rng() < 0.85)
          choice = "autopsia";
      }
      return { kind: "investigate", choice: choice,
               target: sealed.length ? sealed[0].id : null };
    }

    /* --- Ronda de pruebas por turnos --- */
    if (state.phase === "pruebas") {
      var round = state.evidenceRound;
      if (!round || round.currentId !== botId) return null;
      if (round.stage === "shown") return { kind: "evidenceContinue" };
      var hand = (state.evidence[botId] || []).filter(function (card) {
        return !card.presented && card.presentable !== false;
      });
      var useful = hand.filter(function (card) {
        var effect = card.effect || {};
        if (me.role === "lobo") {
          /* El lobo muestra pruebas que no señalan a la manada.
             De las de zona solo conoce su propia casa, como un
             humano: si la zona es la suya, se la guarda. */
          if (effect.kind === "zonePlus")
            return effect.zone !== me.home;
          if (effect.kind === "zonesPlus")
            return (effect.zones || []).indexOf(me.home) < 0;
          if (effect.kind === "playerPlus") {
            var t = engine.playerById(state, effect.targetId);
            return t && t.role !== "lobo";
          }
          if (effect.kind === "pairPlus")
            return !(effect.targetIds || []).some(function (id) {
              var pairPlayer = engine.playerById(state, id);
              return pairPlayer && pairPlayer.role === "lobo";
            });
          return effect.kind === "selfMinus";
        }
        return effect.kind !== "none";
      });
      if (useful.length && rng() < 0.85)
        return { kind: "evidenceShow", evidenceId: useful[0].id };
      return { kind: "evidenceKeep" };
    }

    /* --- Debate clásico: dar el listo --- */
    if (state.phase === "debate") {
      if (!me.alive) return ghostWhisper(state, me, rng);
      return state.debateReady[botId] ? null : { kind: "debateReady" };
    }

    /* --- Sospechar y acusar, en una sola fase --- */
    if (state.phase === "acusacion") {
      if (!me.alive) return ghostWhisper(state, me, rng);
      if (state.accusationConfirmed[botId]) return null;
      if (state.cursed[botId] === state.nightNumber)
        return { kind: "accuse", target: null };
      var accuseOptions = avoidPartner(state, me, others.filter(function (p) {
        return state.blessed[p.id] !== state.nightNumber;
      }));
      if (!accuseOptions.length)
        return { kind: "accuse", target: null };
      if (!state.suspicions[botId]) {
        var suspect = mostSuspected(state, me, accuseOptions, rng);
        if (suspect) return { kind: "suspect", target: suspect.id };
      }
      if (rng() < 0.15) return { kind: "accuse", target: null };
      var accusedBot = accuseOptions.filter(function (p) {
        return p.id === state.suspicions[botId];
      })[0] || mostSuspected(state, me, accuseOptions, rng);
      return { kind: "accuse",
               target: accusedBot ? accusedBot.id : null };
    }

    if (state.phase === "interrogation") {
      /* El acusado habla sin tiempo y cierra con su «Listo». */
      return state.interrogationId === botId
        ? { kind: "interrogationDone" } : null;
    }

    /* --- Últimas palabras con poder --- */
    if (state.phase === "lastwords") {
      if (state.lastWordsId !== botId) return null;
      if (!others.length) return { kind: "lastWords", power: "callar" };
      var power = weighted(rng, me.role === "lobo"
        ? [["maldecir", 0.45], ["acusar", 0.3], ["bendecir", 0.15],
           ["callar", 0.1]]
        : [["acusar", 0.4], ["maldecir", 0.3], ["bendecir", 0.2],
           ["callar", 0.1]]);
      var blessOptions = others.filter(function (p) {
        return me.role !== "lobo" || p.role === "lobo";
      });
      var chosen = power === "bendecir"
        ? leastSuspected(state, me,
            blessOptions.length ? blessOptions : others, rng)
        : mostSuspected(state, me, avoidPartner(state, me, others), rng);
      return { kind: "lastWords", power: power,
               target: chosen ? chosen.id : null };
    }

    /* --- Cazador: disparo integrado en la carta revelada --- */
    if (state.phase === "revealcard" && state.deathCurrent &&
        state.deathCurrent.id === botId &&
        state.deathCurrent.hunterPending) {
      var targets = avoidPartner(state, me, others);
      if (me.role === "lobo") {
        var nw = targets.filter(function (p) { return p.role !== "lobo"; });
        if (nw.length) targets = nw;
      }
      if (!targets.length || rng() < 0.1) return { kind: "hunterPass" };
      var shot = mostSuspected(state, me, targets, rng);
      return shot ? { kind: "hunter", target: shot.id }
        : { kind: "hunterPass" };
    }
    if (state.phase === "hunter" && state.hunterQueue[0] === botId) {
      var classicTargets = avoidPartner(state, me, others);
      if (me.role === "lobo") {
        var nwClassic = classicTargets.filter(function (p) {
          return p.role !== "lobo";
        });
        if (nwClassic.length) classicTargets = nwClassic;
      }
      var classicShot = pick(rng, classicTargets);
      return classicShot ? { kind: "hunter", target: classicShot.id } : null;
    }

    /* --- Votación --- */
    if (state.phase === "vote" || state.phase === "runoff") {
      if (!me.alive) return null;
      if (state.cursed[botId] === state.nightNumber)
        return state.voteConfirmed[botId]
          ? null : { kind: "voteConfirm" };
      if (state.votes[botId])
        return state.voteConfirmed[botId]
          ? null : { kind: "voteConfirm" };
      var options2 = others;
      if (state.phase === "runoff")
        options2 = others.filter(function (p) {
          return state.runoffCandidates.indexOf(p.id) >= 0;
        });
      options2 = avoidPartner(state, me, options2);
      if (!options2.length) return null;
      if (me.role === "vidente") {
        var known = me.seerHistory.filter(function (h) {
          return h.isWolf && options2.some(function (p) {
            return p.id === h.targetId;
          });
        });
        if (known.length && rng() < 0.85)
          return { kind: "vote", target: known[known.length - 1].targetId };
      }
      if (me.role === "lobo" && rng() < 0.95) {
        var nonWolf = options2.filter(function (p) { return p.role !== "lobo"; });
        if (nonWolf.length) options2 = nonWolf;
      }
      /* Con faroles nadie ve el recuento en vivo, tampoco un
         bot: no sigue una mayoría que no puede ver. */
      var tally = engine.votesHidden(state)
        ? { top: [] } : engine.tallyVotes(state.votes);
      var followed = tally.top.filter(function (id) {
        return options2.some(function (p) { return p.id === id; });
      });
      if (followed.length && rng() < 0.35)
        return { kind: "vote", target: followed[0] };
      var choiceVote = mostSuspected(state, me, options2, rng);
      return choiceVote ? { kind: "vote", target: choiceVote.id } : null;
    }

    return null;
  }

  global.Lobo = global.Lobo || {};
  global.Lobo.bots = { decision: botDecision };
  if (typeof module !== "undefined" && module.exports)
    module.exports = { decision: botDecision };
})(typeof window !== "undefined" ? window : globalThis);
