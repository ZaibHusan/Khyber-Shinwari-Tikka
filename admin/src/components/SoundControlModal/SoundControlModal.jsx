import { useState } from 'react';
import { Volume2, VolumeX, Play, X, Mic } from 'lucide-react';
import {
  SOUND_EVENT_META,
  getSoundPrefs,
  saveSoundPrefs,
  playSoundEvent,
  unlockAudio,
} from '../../utils/soundSystem';
import './SoundControlModal.css';

export default function SoundControlModal({ isOpen, onClose, onPrefsChange }) {
  const [prefs, setPrefs] = useState(() => getSoundPrefs());

  if (!isOpen) return null;

  const updatePrefs = (next) => {
    setPrefs(next);
    saveSoundPrefs(next);
    if (onPrefsChange) onPrefsChange(next);
  };

  const toggleMaster = () => {
    unlockAudio();
    updatePrefs({ ...prefs, masterEnabled: !prefs.masterEnabled });
  };

  const toggleVoice = () => {
    unlockAudio();
    updatePrefs({ ...prefs, voiceEnabled: !prefs.voiceEnabled });
  };

  const handleVolumeChange = (val) => {
    updatePrefs({ ...prefs, volume: Number(val) });
  };

  const toggleEvent = (key) => {
    unlockAudio();
    const current = prefs.events?.[key] || { enabled: true, style: 'pop' };
    updatePrefs({
      ...prefs,
      events: {
        ...prefs.events,
        [key]: { ...current, enabled: !current.enabled },
      },
    });
  };

  const changeEventStyle = (key, style) => {
    unlockAudio();
    const current = prefs.events?.[key] || { enabled: true, style };
    const next = {
      ...prefs,
      events: {
        ...prefs.events,
        [key]: { ...current, style },
      },
    };
    updatePrefs(next);
    playSoundEvent(key, { force: true });
  };

  return (
    <div className="snd-backdrop" onClick={onClose}>
      <div
        className="snd-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Admin Sound Controls"
      >
        <div className="snd-head">
          <div>
            <h3>Sound &amp; Voice Controls</h3>
            <small>Crisp clicks, rich chimes, and clear voice alerts</small>
          </div>
          <button type="button" className="snd-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="snd-body">
          {/* Master & Voice Toggles */}
          <div className="snd-top-toggles">
            <button
              type="button"
              className={`snd-pill-toggle ${prefs.masterEnabled ? 'is-on' : ''}`}
              onClick={toggleMaster}
            >
              {prefs.masterEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
              <span>{prefs.masterEnabled ? 'All Sounds: ON' : 'All Sounds: MUTED'}</span>
            </button>

            <button
              type="button"
              className={`snd-pill-toggle ${prefs.voiceEnabled ? 'is-on' : ''}`}
              onClick={toggleVoice}
            >
              <Mic size={16} />
              <span>{prefs.voiceEnabled ? 'Voice Alerts: ON' : 'Voice Alerts: OFF'}</span>
            </button>
          </div>

          {/* Master Volume */}
          <div className="snd-volume-row">
            <label htmlFor="snd-volume-range">
              Volume ({Math.round((prefs.volume ?? 0.75) * 100)}%)
            </label>
            <input
              id="snd-volume-range"
              type="range"
              min="0.1"
              max="1"
              step="0.05"
              value={prefs.volume ?? 0.75}
              onChange={(e) => handleVolumeChange(e.target.value)}
            />
          </div>

          {/* Per-Event Controls */}
          <div className="snd-events-list">
            {SOUND_EVENT_META.map((meta) => {
              const cfg = prefs.events?.[meta.key] || {
                enabled: true,
                style: meta.styles[0].id,
              };
              return (
                <div key={meta.key} className="snd-event-row">
                  <div className="snd-event-info">
                    <label className="snd-event-check">
                      <input
                        type="checkbox"
                        checked={Boolean(cfg.enabled)}
                        onChange={() => toggleEvent(meta.key)}
                      />
                      <strong>{meta.label}</strong>
                    </label>
                    <small>{meta.description}</small>
                    {meta.defaultVoice && (
                      <span className="snd-voice-chip">
                        Voice: &ldquo;{meta.defaultVoice}&rdquo;
                      </span>
                    )}
                  </div>

                  <div className="snd-event-controls">
                    <select
                      value={cfg.style}
                      onChange={(e) => changeEventStyle(meta.key, e.target.value)}
                      aria-label={`${meta.label} sound style`}
                    >
                      {meta.styles.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="snd-test-btn"
                      onClick={() => {
                        unlockAudio();
                        playSoundEvent(meta.key, { force: true });
                      }}
                      title="Test sound"
                    >
                      <Play size={13} /> Test
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="snd-foot">
          <button type="button" className="snd-done-btn" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
