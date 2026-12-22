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
    var totals = engine.suspicionCounts(state);
    score += (totals[p.id] || 0) * 1.1;
    if (state.finalAccusation &&
        state.finalAccusation.targetId === p.id &&
        state.finalAccusation.day === state.nightNumber) score += 3;
    (state.evidence[me.id] || []).forEach(function (card) {
      var effect = card.effect || {};
      if (effect.kind === "zonePlus" && p.home === effect.zone) score += 3.2;
      if (effect.kind === "zonesPlus" &&
          (effect.zones || []).indexOf(p.home) >= 0) score += 1.2;
      if (effect.kind === "zoneMinus" && p.home === effect.zone) score -= 1.5;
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

  /* Consejo de fantasmas bot: de noche predice quién morirá
     (suele caer alguien en quien el pueblo confía; a veces, nadie)
     y de día quién será votado (el más sospechado; a veces, nadie).
     Nunca da el listo. */
  function ghostPrediction(state, me, rng, kind) {
    var alive = engine.alivePlayers(state);
    if (!alive.length) return null;
    var picks = state.predictions[me.id] || [];
    if (picks.some(function (x) {
      return x.kind === kind && x.day === state.nightNumber;
    })) return null;
    if (kind === "night") {
      if (rng() < 0.18)
        return { kind: "predict", predictionKind: "night", target: null };
      var preyOptions = alive.filter(function (p) {
        return me.role !== "lobo" || p.role !== "lobo";
      });
      var prey = leastSuspected(state, me,
        preyOptions.length ? preyOptions : alive, rng);
      return prey ? { kind: "predict", predictionKind: "night",
                      target: prey.id } : null;
    }
    if (rng() < 0.12)
      return { kind: "predict", predictionKind: "day", target: null };
    var voted = mostSuspected(state, me, alive, rng);
    return voted ? { kind: "predict", predictionKind: "day",
                     target: voted.id } : null;
  }
  function ghostBellDecision(state, me, rng) {
    /* Solo con la campana cargada por los aciertos de todos:
       sin carga no hay toque que valga. Cargada, los bots
       participan como un fantasma más para llegar a la mayoría. */
    if (me.alive || !state.ghostBell ||
        !engine.ghostBellReady(state)) return null;
    if (["investigate", "resultado", "pruebas", "debate", "acusacion"]
        .indexOf(state.phase) < 0) return null;
    if (state.ghostBell.day === state.nightNumber &&
        state.ghostBell.votes[me.id]) return null;
    var deadCount = state.players.filter(function (p) {
      return !p.alive;
    }).length;
    var wolves = engine.aliveWolves(state).length;
    var others = engine.alivePlayers(state).length - wolves;
    var urgent = wolves >= others - 1;
    /* Voluntad estable por fantasma, día y fase: si no quiere
       tocarla ahora, no se retira el dado en cada difusión. */
    var seedText = me.id + "|" + state.nightNumber + "|" + state.phase +
      "|" + deadCount + "|" + wolves + "|" + others + "|" +
      (state.ghostBell.rings || 0);
    var seed = 0;
    for (var i = 0; i < seedText.length; i++)
      seed = (seed * 31 + seedText.charCodeAt(i)) >>> 0;
    var willing = ((seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    /* Cargada cuesta aciertos: casi siempre merece sonar hoy,
       y si hoy no sale la mayoría, mañana se vuelve a intentar
       (la carga se guarda). */
    if (urgent || willing < 0.85 ||
        state.phase === "acusacion")
      return { kind: "ghostBell" };
    return null;
  }
  function ghostDayDecision(state, me, rng) {
    return ghostPrediction(state, me, rng, "day") ||
      ghostBellDecision(state, me, rng);
  }

  function publicPlace(rng) {
    return pick(rng, config.PUBLIC_PLACES).id;
  }
  /* Destino nocturno: el pueblo sale a hacer tareas; a veces duerme
     en casa, seguro pero sin sumar. Los lobos NO duermen en casa:
     siempre salen a un lugar a cazar o fingir tarea; la manada
     tiende a converger para tener presa, como hablando en la mesa. */
  function chooseDestination(state, me, rng) {
    if (!me.alive) return "casa"; /* los muertos no eligen lugar */
    if (me.role === "lobo") {
      if (rng() < 0.65) {
        var places = config.PUBLIC_PLACES;
        return places[(state.nightNumber * 2 + 1) % places.length].id;
      }
      return publicPlace(rng);
    }
    return rng() < 0.72 ? publicPlace(rng) : "casa";
  }

  /* Probabilidades de acierto de los minijuegos bot de tarea. La
     caza no tiene una fija: depende de la situación (testigos en
     el lugar y estilo), con la probabilidad equivalente del
     modelo compartido (config.huntDifficulty). */
  var MINIGAME_SKILL = { dormir: 0.95, tarea: 0.82 };

  function botDecision(state, botId, rng) {
    rng = rng || Math.random;
    var me = engine.playerById(state, botId);
    if (!me) return null;
    var alive = engine.alivePlayers(state);
    var others = alive.filter(function (p) { return p.id !== botId; });

    if (state.phase === "reveal")
      return state.ready[botId] ? null : { kind: "ready" };

    /* Muertos de día: predicción y campana, también con la puerta
       «Listo» abierta para los vivos. Nunca dan el listo. */
    if (!me.alive && ["dawn", "investigate", "resultado", "pruebas",
        "debate", "acusacion", "interrogation"].indexOf(state.phase) >= 0) {
      var ghostDay = ghostDayDecision(state, me, rng);
      if (ghostDay) return ghostDay;
      if (state.phase !== "acusacion" && state.phase !== "debate")
        return null;
    }

    /* Puerta «Listo»: los bots dan el listo solos. */
    if (state.gate) {
      return state.gate.required.indexOf(botId) >= 0 &&
        !state.gate.ready[botId] ? { kind: "gateReady" } : null;
    }

    /* --- Noche del mapa --- */
    if (state.phase === "night" && state.settings.valleVivo) {
      var night = state.night;
      if (!me.alive) return ghostPrediction(state, me, rng, "night");
      if (night.round === 3) {
        if (me.role !== "lobo") return null;
        if (night.victimConfirmed[botId]) return null;
        if (night.victimVotes[botId]) return { kind: "victimConfirm" };
        var victimOptions = (night.victimOptions || []).map(function (a) {
          return engine.playerById(state, a.targetId);
        }).filter(Boolean);
        if (!victimOptions.length) return null;
        var chosenPrey = leastSuspected(state, me, victimOptions, rng);
        return chosenPrey ? { kind: "victimVote", target: chosenPrey.id }
          : null;
      }
      var confirmed = night.round === 1 ? night.confirmed[botId]
        : night.confirmedGame[botId];
      if (confirmed) return null;
      if (night.round === 2) {
        var dest = night.destinations[botId] || "casa";
        if (me.alive && me.role === "lobo") {
          var pool = engine.huntTargetsFor(state, me);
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
        var kindBot = dest === "casa" ? "dormir" : "tarea";
        var okBot = rng() < MINIGAME_SKILL[kindBot];
        return { kind: "minigame", hunt: false, success: okBot,
                 score: okBot ? 1 : 0 };
      }
      if (night.round === 1) {
        var destination = chooseDestination(state, me, rng);
        if (!me.alive) {
          /* Espera camuflada: sin lugar, sin tarea y sin objetivo.
             El susurro, si toca, se elige de día en el debate. */
          return { kind: "nightMove", destination: "casa",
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
          var checked = {};
          me.seerHistory.forEach(function (h) {
            if (h.type === "identidad") checked[h.targetId] = true;
          });
          var unknown = others.filter(function (p) { return !checked[p.id]; });
          var seen = pick(rng, unknown.length ? unknown : others);
          var vision = rng() < 0.9 ? "identidad" : "rastro";
          return { kind: "nightMove", destination: destination,
                   option: vision, target: seen ? seen.id : null };
        }
        if (me.role === "protector") {
          /* Solo personas, él incluido, máximo 3 en la partida.
             A veces se guarda la protección para otra noche. */
          if (me.protectorUses >= config.PROTECTOR_MAX_USES ||
              rng() < 0.2) {
            return { kind: "nightMove", destination: destination,
                     option: "persona", target: null };
          }
          var guardOptions = alive.filter(function (p) {
            return p.id !== me.protectorLastPerson;
          });
          var guard = pick(rng, guardOptions);
          return { kind: "nightMove", destination: destination,
                   option: "persona", target: guard ? guard.id : null };
        }
        if (me.role === "bruja") {
          var poison = null;
          if (me.potions.death && state.nightNumber >= 2 && rng() < 0.25) {
            var cand = mostSuspected(state, me, others, rng);
            poison = cand ? cand.id : null;
          }
          /* Decide antes de la caza si salvaría si atacan a alguien. */
          return { kind: "nightMove", destination: destination,
                   option: poison ? "veneno" : "guardar", target: poison,
                   saveIfAttacked: !!(me.potions.life && rng() < 0.7) };
        }
        /* Aldeano/Cazador: destino y tarea, sin vigilar a nadie. */
        return { kind: "nightMove", destination: destination,
                 target: null };
      }
      return null;
    }

    /* --- Noche clásica --- */
    if (state.phase === "night") {
      if (!me.alive) return ghostPrediction(state, me, rng, "night");
      var role = engine.currentStepRole(state);
      if (!me.alive || me.role !== role) return null;
      if (role === "protector") {
        if (me.protectorUses >= config.PROTECTOR_MAX_USES)
          return { kind: "protect", target: null };
        var options = alive.filter(function (p) { return p.id !== me.protectorLast; });
        var t = rng() < 0.3 && me.id !== me.protectorLast
          ? me : pick(rng, options);
        return { kind: "protect", target: t ? t.id : null };
      }
      if (role === "lobo") {
        if (state.night.wolfVotes[botId])
          return state.night.wolfConfirmed[botId]
            ? null : { kind: "wolfConfirm" };
        var preyClassic = alive.filter(function (p) { return p.role !== "lobo"; });
        if (!preyClassic.length) return null;
        var idxClassic = (state.nightNumber * 7 + alive.length * 3) % preyClassic.length;
        return { kind: "wolfVote", target: preyClassic[idxClassic].id };
      }
      if (role === "vidente") {
        if (state.night.seerTarget) return { kind: "seerDone" };
        var checkedClassic = {};
        me.seerHistory.forEach(function (h) { checkedClassic[h.targetId] = true; });
        var unknownClassic = others.filter(function (p) {
          return !checkedClassic[p.id];
        });
        var seenClassic = pick(rng,
          unknownClassic.length ? unknownClassic : others);
        return seenClassic ? { kind: "seer", target: seenClassic.id }
          : { kind: "seerDone" };
      }
      if (role === "bruja") {
        var save = !!(state.night.wolfVictim && me.potions.life && rng() < 0.75);
        var poisonClassic = null;
        if (me.potions.death && state.nightNumber >= 2 && rng() < 0.25) {
          var candClassic = others.filter(function (p) {
            return p.id !== state.night.wolfVictim;
          });
          var victimClassic = pick(rng, candClassic);
          poisonClassic = victimClassic ? victimClassic.id : null;
        }
        return { kind: "witch", save: save, poison: poisonClassic };
      }
      return null;
    }

    /* --- Investigación diurna: pista personal o autopsia --- */
    if (state.phase === "investigate") {
      if (!me.alive) return ghostDayDecision(state, me, rng);
      if (state.investigation.confirmed[botId]) return null;
      var sealed = state.players.filter(function (p) {
        return !p.alive && p.sealed;
      });
      var choice = "pista";
      if (sealed.length && me.role !== "lobo") {
        /* En la mesa el pueblo se coordina hablando: dos voluntarios
           hacen la autopsia y el resto recoge su pista. */
        var townAlive = alive.filter(function (p) { return p.role !== "lobo"; });
        var myTownIndex = townAlive.map(function (p) { return p.id; })
          .indexOf(botId);
        if (myTownIndex >= 0 && myTownIndex < 2 && rng() < 0.85)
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
          /* El lobo muestra pruebas que no señalan a la manada. */
          if (effect.kind === "zonePlus")
            return !alive.some(function (p) {
              return p.role === "lobo" && p.home === effect.zone;
            });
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
      if (!me.alive) return ghostDayDecision(state, me, rng);
      return state.debateReady[botId] ? null : { kind: "debateReady" };
    }

    /* --- Sospechar y acusar, en una sola fase --- */
    if (state.phase === "acusacion") {
      if (!me.alive) {
        /* El fantasma predice, puede tocar la campana y susurra;
           nunca da el listo. */
        var prediction = ghostDayDecision(state, me, rng);
        if (prediction) return prediction;
        if (me.silenced ||
            state.whispersUsed[botId] === state.nightNumber ||
            !alive.length) return null;
        var ghostTarget = mostSuspected(state, me, alive, rng);
        return { kind: "whisper", target: ghostTarget.id,
                 phrase: pick(rng, config.WHISPERS) };
      }
      if (state.accusationConfirmed[botId]) return null;
      if (state.cursed[botId] === state.nightNumber)
        return { kind: "accuse", target: null };
      var accuseOptions = others.filter(function (p) {
        return state.blessed[p.id] !== state.nightNumber;
      });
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
        : mostSuspected(state, me, others, rng);
      return { kind: "lastWords", power: power,
               target: chosen ? chosen.id : null };
    }

    /* --- Cazador: disparo integrado en la carta revelada --- */
    if (state.phase === "revealcard" && state.deathCurrent &&
        state.deathCurrent.id === botId &&
        state.deathCurrent.hunterPending) {
      var targets = others;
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
      var classicTargets = others;
      if (me.role === "lobo") {
        var nwClassic = classicTargets.filter(function (p) {
          return p.role !== "lobo";
        });
        if (nwClassic.length) classicTargets = nwClassic;
      }
      var classicShot = pick(rng, classicTargets);
      return classicShot ? { kind: "hunter", target: classicShot.id } : null;
    }

    /* --- Fantasma en el resto del día: predicción y campana --- */
    if (!me.alive && ["dawn", "resultado", "pruebas", "interrogation"]
        .indexOf(state.phase) >= 0)
      return ghostDayDecision(state, me, rng);

    /* --- Votación --- */
    if (state.phase === "vote" || state.phase === "runoff") {
      if (!me.alive) return null;
      if (state.votes[botId])
        return state.voteConfirmed[botId]
          ? null : { kind: "voteConfirm" };
      var options2 = others;
      if (state.phase === "runoff")
        options2 = others.filter(function (p) {
          return state.runoffCandidates.indexOf(p.id) >= 0;
        });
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
      var tally = engine.tallyVotes(state.votes);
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
