import { useState, useCallback, useRef, useEffect } from "react";
import "./index.css";

type GameState = "idle" | "spinning" | "ready" | "fired" | "dead";

function App() {
  const [gameState, setGameState] = useState<GameState>("idle");
  const [chambers, setChambers] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
    false,
  ]);
  const [currentChamber, setCurrentChamber] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [roundsSurvived, setRoundsSurvived] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [showFlash, setShowFlash] = useState(false);
  const [shakeScreen, setShakeScreen] = useState(false);
  const [cylinderSpin, setCylinderSpin] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const getAudioContext = useCallback(() => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext ||
        (window as any).webkitAudioContext)();
    }
    return audioCtxRef.current;
  }, []);

  const playClickSound = useCallback(() => {
    try {
      const ctx = getAudioContext();
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);
      oscillator.frequency.setValueAtTime(800, ctx.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(
        200,
        ctx.currentTime + 0.1
      );
      gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + 0.1);
    } catch (e) {
      // Audio not supported
    }
  }, [getAudioContext]);

  const playBangSound = useCallback(() => {
    try {
      const ctx = getAudioContext();
      const bufferSize = ctx.sampleRate * 0.5;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 3);
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(0.8, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
      source.connect(gainNode);
      gainNode.connect(ctx.destination);
      source.start(ctx.currentTime);
    } catch (e) {
      // Audio not supported
    }
  }, [getAudioContext]);

  const playSpinSound = useCallback(() => {
    try {
      const ctx = getAudioContext();
      for (let i = 0; i < 8; i++) {
        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);
        const time = ctx.currentTime + i * 0.08;
        oscillator.frequency.setValueAtTime(
          400 + Math.random() * 200,
          time
        );
        gainNode.gain.setValueAtTime(0.1, time);
        gainNode.gain.exponentialRampToValueAtTime(0.01, time + 0.05);
        oscillator.start(time);
        oscillator.stop(time + 0.05);
      }
    } catch (e) {
      // Audio not supported
    }
  }, [getAudioContext]);

  const initGame = useCallback(() => {
    const newChambers = [false, false, false, false, false, false];
    const bulletPos = Math.floor(Math.random() * 6);
    newChambers[bulletPos] = true;
    setChambers(newChambers);
    setCurrentChamber(0);
    setRoundsSurvived(0);
    setGameState("idle");
    setRotation(0);
  }, []);

  const spinCylinder = useCallback(() => {
    playSpinSound();
    setCylinderSpin(true);
    setGameState("spinning");

    const newChambers = [false, false, false, false, false, false];
    const bulletPos = Math.floor(Math.random() * 6);
    newChambers[bulletPos] = true;
    const newCurrent = Math.floor(Math.random() * 6);

    setTimeout(() => {
      setChambers(newChambers);
      setCurrentChamber(newCurrent);
      setRotation((prev) => prev + 720 + Math.random() * 360);
      setCylinderSpin(false);
      setGameState("ready");
      playClickSound();
    }, 1500);
  }, [playSpinSound, playClickSound]);

  const pullTrigger = useCallback(() => {
    if (gameState !== "ready") return;

    setGameState("fired");

    if (chambers[currentChamber]) {
      // BANG!
      playBangSound();
      setTimeout(() => {
        setShowFlash(true);
        setShakeScreen(true);
        setGameState("dead");
        setBestScore((prev) => Math.max(prev, roundsSurvived));
        setTimeout(() => {
          setShowFlash(false);
          setShakeScreen(false);
        }, 300);
      }, 300);
    } else {
      // Click - survived
      playClickSound();
      setRoundsSurvived((prev) => prev + 1);
      const nextChamber = (currentChamber + 1) % 6;
      setCurrentChamber(nextChamber);
      setRotation((prev) => prev + 60);
      setTimeout(() => {
        setGameState("ready");
      }, 500);
    }
  }, [gameState, chambers, currentChamber, playBangSound, playClickSound, roundsSurvived]);

  useEffect(() => {
    initGame();
  }, [initGame]);

  const getStatusMessage = () => {
    switch (gameState) {
      case "idle":
        return "Spin the cylinder to begin...";
      case "spinning":
        return "Spinning...";
      case "ready":
        return "Pull the trigger... or spin again";
      case "fired":
        return "*click*";
      case "dead":
        return "💀 BANG! Game Over 💀";
      default:
        return "";
    }
  };

  return (
    <div className={`game-container ${shakeScreen ? "shake" : ""}`}>
      {showFlash && <div className="flash-overlay" />}

      <div className="game-header">
        <h1 className="game-title">
          <span className="title-icon">🎯</span>
          RUSSIAN ROULETTE
          <span className="title-icon">🎯</span>
        </h1>
      </div>

      <div className="stats-bar">
        <div className="stat">
          <span className="stat-label">ROUNDS SURVIVED</span>
          <span className="stat-value">{roundsSurvived}</span>
        </div>
        <div className="stat">
          <span className="stat-label">BEST SCORE</span>
          <span className="stat-value best">{bestScore}</span>
        </div>
      </div>

      <div className="cylinder-container">
        <div
          className={`cylinder ${cylinderSpin ? "spinning" : ""} ${gameState === "dead" ? "dead-cylinder" : ""}`}
          style={{ transform: `rotate(${rotation}deg)` }}
        >
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className={`chamber ${
                i === currentChamber && gameState === "ready"
                  ? "chamber-active"
                  : ""
              } ${
                i === currentChamber && gameState === "dead"
                  ? "chamber-bullet"
                  : ""
              }`}
              style={{
                transform: `rotate(${i * 60}deg) translateY(-80px)`,
              }}
            >
              <div className="chamber-inner">
                {i === currentChamber && gameState === "dead" && (
                  <div className="bullet-indicator">●</div>
                )}
              </div>
            </div>
          ))}
          <div className="cylinder-center">
            <div className="cylinder-pin" />
          </div>
        </div>
        <div className="cylinder-indicator">▼</div>
      </div>

      <div className="chamber-display">
        <div className="chamber-row">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className={`mini-chamber ${
                i === currentChamber && gameState === "ready"
                  ? "mini-active"
                  : ""
              } ${
                i === currentChamber && gameState === "dead"
                  ? "mini-dead"
                  : ""
              } ${i < currentChamber && gameState !== "idle" && gameState !== "spinning" ? "mini-fired" : ""}`}
            >
              {i === currentChamber && gameState === "dead" ? "💥" : ""}
            </div>
          ))}
        </div>
      </div>

      <div className={`status-message ${gameState === "dead" ? "dead-message" : ""}`}>
        {getStatusMessage()}
      </div>

      <div className="controls">
        <button
          className={`btn btn-spin ${gameState === "spinning" ? "disabled" : ""}`}
          onClick={spinCylinder}
          disabled={gameState === "spinning"}
        >
          <span className="btn-icon">🔄</span>
          SPIN
        </button>
        <button
          className={`btn btn-trigger ${gameState !== "ready" ? "disabled" : ""} ${gameState === "fired" ? "fired" : ""}`}
          onClick={pullTrigger}
          disabled={gameState !== "ready"}
        >
          <span className="btn-icon">🔫</span>
          PULL TRIGGER
        </button>
      </div>

      {gameState === "dead" && (
        <button className="btn btn-restart" onClick={initGame}>
          <span className="btn-icon">🔄</span>
          PLAY AGAIN
        </button>
      )}

      <div className="game-footer">
        <p>⚠️ This is just a game. No actual harm involved!</p>
      </div>
    </div>
  );
}

export default App;
