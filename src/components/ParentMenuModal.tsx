import { useRef, useState } from 'react';
import { soundEngine } from '../core/audio';
import { speechEngine } from '../core/speech';
import { exportBackupJson, parseBackupJson } from '../core/storage';
import { THEME_LIST } from '../core/themes';
import type { AppSaveData, ThemeId } from '../core/types';

interface ParentMenuModalProps {
  saveData: AppSaveData;
  timerRemainingSec: number | null;
  onChangeTheme: (themeId: ThemeId) => void;
  onChangeVolume: (vol: number) => void;
  onSetTimerMinutes: (minutes: number | null) => void;
  onImportData: (data: AppSaveData) => void;
  onResetAll: () => void;
  isFullscreen: boolean;
  canFullscreen: boolean;
  onToggleFullscreen: () => void;
  onClose: () => void;
}

const TIMER_OPTIONS: Array<{ label: string; minutes: number | null }> = [
  { label: 'なし', minutes: null },
  { label: '5ふん', minutes: 5 },
  { label: '10ぷん', minutes: 10 },
  { label: '15ふん', minutes: 15 },
  { label: '20ぷん', minutes: 20 },
  { label: '30ぷん', minutes: 30 },
];

export function ParentMenuModal({
  saveData,
  timerRemainingSec,
  onChangeTheme,
  onChangeVolume,
  onSetTimerMinutes,
  onImportData,
  onResetAll,
  isFullscreen,
  canFullscreen,
  onToggleFullscreen,
  onClose,
}: ParentMenuModalProps) {
  const [feedback, setFeedback] = useState<string>('');
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const speechStatus = speechEngine.getStatus();
  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

  const handleExport = () => {
    const json = exportBackupJson(saveData);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kirakira-omochabako-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback('バックアップファイルを ほぞんしました！');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseBackupJson(text);
      onImportData(parsed);
      setFeedback('データを ふくげんしました！');
    } catch {
      setFeedback('ファイルの よみこみに しっぱいしました。');
    }
    e.target.value = '';
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="おうちのひと メニュー"
      onClick={onClose}
    >
      <div className="modal-card modal-card-wide" onClick={(e) => e.stopPropagation()}>
        <div className="parent-header">
          <h2>👑 おうちのひと メニュー</h2>
          <button type="button" className="parent-close-btn" onClick={onClose}>
            とじる
          </button>
        </div>

        <div className="parent-section">
          <h3>🎨 テーマ きせかえ</h3>
          <div className="theme-grid">
            {THEME_LIST.map((theme) => (
              <button
                key={theme.id}
                type="button"
                className={`theme-option ${saveData.themeId === theme.id ? 'active' : ''}`}
                onClick={() => {
                  onChangeTheme(theme.id);
                  soundEngine.playSparkle();
                }}
              >
                <span className="theme-swatch" style={{ background: theme.cssVars['--bg-gradient'] }}>
                  {theme.emoji}
                </span>
                <div>
                  <div className="theme-option-name">{theme.name}</div>
                  <div className="theme-option-desc">{theme.description}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="parent-section">
          <h3>🔊 おんりょう（{Math.round(saveData.volume * 100)}%）</h3>
          <div className="volume-row">
            <span>🔈</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={saveData.volume}
              onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
            />
            <span>🔊</span>
            <button
              type="button"
              className="parent-action-btn"
              onClick={() => soundEngine.playSparkle()}
            >
              テストおん
            </button>
          </div>
        </div>

        <div className="parent-section">
          <h3>
            🌙 おやすみタイマー
            {timerRemainingSec !== null &&
              `（のこり ${Math.floor(timerRemainingSec / 60)}:${String(timerRemainingSec % 60).padStart(2, '0')}）`}
          </h3>
          <div className="timer-chip-row">
            {TIMER_OPTIONS.map((opt) => (
              <button
                key={opt.label}
                type="button"
                className={`timer-chip ${
                  (opt.minutes === null && timerRemainingSec === null) ? 'active' : ''
                }`}
                onClick={() => {
                  onSetTimerMinutes(opt.minutes);
                  soundEngine.playPop(680);
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="parent-section">
          <h3>🔒 ぜんがめん ＆ ごそうさ ぼうし</h3>
          <button
            type="button"
            className="parent-action-btn"
            disabled={!canFullscreen}
            aria-pressed={isFullscreen}
            style={!canFullscreen ? { opacity: 0.45, cursor: 'not-allowed' } : undefined}
            onClick={() => {
              soundEngine.playPop(700);
              onToggleFullscreen();
            }}
          >
            {isFullscreen ? '↩ ぜんがめん を かいじょ' : '⛶ ぜんがめん にする（OSバーを かくす）'}
          </button>
          {!canFullscreen && (
            <div className="status-note">
              このブラウザ／端末では ぜんがめん が つかえません（ホーム画面に追加したPWAで おためしください）。
            </div>
          )}
          <div className="status-note">
            💡 タブレットの「アプリの固定（Android）」／「アクセスガイド（iPad）」と くみあわせると かんぜんロックに なります。
          </div>
        </div>

        <div className="parent-section">
          <h3>💾 データ管理（ブラウザ保存）</h3>
          <div className="backup-row">
            <button type="button" className="parent-action-btn" onClick={handleExport}>
              ⬇️ バックアップ保存（JSON）
            </button>
            <button
              type="button"
              className="parent-action-btn"
              onClick={() => fileInputRef.current?.click()}
            >
              ⬆️ バックアップ復元
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
            {!confirmReset ? (
              <button
                type="button"
                className="parent-action-btn danger"
                onClick={() => setConfirmReset(true)}
              >
                🗑️ データ初期化
              </button>
            ) : (
              <button
                type="button"
                className="parent-action-btn danger"
                onClick={() => {
                  onResetAll();
                  setConfirmReset(false);
                  setFeedback('すべてのデータを 初期化しました。');
                }}
              >
                ⚠️ 本当に初期化する
              </button>
            )}
          </div>
          {feedback && <div className="status-note">✨ {feedback}</div>}
          <div className="status-note">
            つうしん状態：{isOnline ? 'オンライン' : 'オフライン（PWA動作中）'} ／ 日本語よみあげ音声：
            {speechStatus.hasJapaneseVoice
              ? `利用可能（${speechStatus.voiceName}）`
              : '端末に日本語音声が見つかりません（設定で日本語TTSを有効にすると発音されます）'}
          </div>
        </div>
      </div>
    </div>
  );
}
