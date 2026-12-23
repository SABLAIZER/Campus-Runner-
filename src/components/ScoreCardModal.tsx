import { useEffect, useRef, useState } from 'react';
import { Download, Share2, X } from 'lucide-react';
import { RunFinishedSummary } from '../game/CampusRunnerEngine';
import { CHARACTER_SKINS } from '../game/skins';

interface ScoreCardModalProps {
  summary: RunFinishedSummary;
  playerName: string;
  onClose: () => void;
}

function formatRunTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function ScoreCardModal({ summary, playerName, onClose }: ScoreCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [dataUrl, setDataUrl] = useState<string>('');
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);

  const skin = CHARACTER_SKINS.find((s) => s.id === summary.selectedSkin);
  const characterName = skin?.name ?? 'Aizer';
  const swatchA = skin?.swatchPrimary ?? '#8fb86d';
  const swatchB = skin?.swatchSecondary ?? '#4e7436';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1080;
    const H = 1080;
    canvas.width = W;
    canvas.height = H;

    // Rich dark campus night gradient background
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#020617');
    bg.addColorStop(0.55, '#0f172a');
    bg.addColorStop(1, '#064e3b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle decorative geometric arcs
    ctx.fillStyle = 'rgba(250, 204, 21, 0.08)';
    ctx.beginPath();
    ctx.arc(920, 170, 280, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
    ctx.beginPath();
    ctx.arc(140, 960, 320, 0, Math.PI * 2);
    ctx.fill();

    // Inner bordered card frame
    drawRoundedRect(ctx, 64, 64, W - 128, H - 128, 42);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.stroke();

    // Ghana Tricolour Accent Bar
    const barY = 128;
    const barW = 240;
    const barX = (W - barW) / 2;
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(barX, barY, barW / 3, 12);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(barX + barW / 3, barY, barW / 3, 12);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(barX + (barW * 2) / 3, barY, barW / 3, 12);

    // Title
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 68px system-ui, -apple-system, sans-serif';
    ctx.fillText('CAMPUS RUNNER', W / 2, 226);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 28px system-ui, -apple-system, sans-serif';
    ctx.fillText(playerName.slice(0, 32), W / 2, 276);

    // Big Score Block
    ctx.fillStyle = '#facc15';
    ctx.font = '800 26px system-ui, -apple-system, sans-serif';
    ctx.fillText('FINAL SCORE', W / 2, 378);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 132px system-ui, -apple-system, sans-serif';
    ctx.fillText(summary.score.toLocaleString(), W / 2, 502);

    if (summary.score >= summary.bestScore && summary.score > 0) {
      drawRoundedRect(ctx, W / 2 - 140, 526, 280, 48, 24);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.18)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.6)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.font = '800 24px system-ui, -apple-system, sans-serif';
      ctx.fillText('NEW BEST SCORE', W / 2, 558);
    }

    // 4 Stat Tiles
    const stats = [
      { label: 'RUN COINS', value: `+${summary.runCoins}`, color: '#fcd34d' },
      { label: 'TIME SURVIVED', value: formatRunTime(summary.elapsedSeconds), color: '#e2e8f0' },
      { label: 'MAX COMBO', value: summary.maxCombo >= 2 ? `x${summary.maxCombo}` : 'x1', color: '#38bdf8' },
      { label: 'CHARACTER', value: characterName, color: '#6ee7b7' },
    ];

    const tileW = 420;
    const tileH = 128;
    const gapX = 36;
    const gapY = 28;
    const startX = (W - (tileW * 2 + gapX)) / 2;
    const startY = 626;

    stats.forEach((st, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = startX + col * (tileW + gapX);
      const y = startY + row * (tileH + gapY);

      drawRoundedRect(ctx, x, y, tileW, tileH, 24);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 22px system-ui, -apple-system, sans-serif';
      ctx.fillText(st.label, x + 32, y + 48);

      ctx.fillStyle = st.color;
      ctx.font = '800 44px system-ui, -apple-system, sans-serif';
      ctx.fillText(st.value, x + 32, y + 98);

      if (i === 3) {
        ctx.fillStyle = swatchA;
        ctx.fillRect(x + tileW - 88, y + 42, 24, 44);
        ctx.fillStyle = swatchB;
        ctx.fillRect(x + tileW - 64, y + 42, 24, 44);
      }
    });

    // Optional campus reached badge
    ctx.textAlign = 'center';
    if (summary.campusReached) {
      ctx.fillStyle = '#34d399';
      ctx.font = '700 28px system-ui, -apple-system, sans-serif';
      ctx.fillText(`Reached ${summary.campusReached}`, W / 2, 956);
    } else {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 24px system-ui, -apple-system, sans-serif';
      ctx.fillText('Dodge Trotros · Outrun the Lecturer', W / 2, 956);
    }

    setDataUrl(canvas.toDataURL('image/png'));
  }, [summary, playerName, characterName, swatchA, swatchB]);

  const handleDownload = () => {
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.download = `campus-runner-score-${summary.score}.png`;
    link.href = dataUrl;
    link.click();
    setCopiedMsg('Score card saved!');
    window.setTimeout(() => setCopiedMsg(null), 2000);
  };

  const handleShare = async () => {
    const shareText = `I scored ${summary.score.toLocaleString()} pts in Campus Runner as ${characterName}! Can you beat me?`;
    try {
      if (navigator.share && canvasRef.current) {
        const blob = await new Promise<Blob | null>((resolve) =>
          canvasRef.current?.toBlob((b) => resolve(b), 'image/png'),
        );
        if (blob) {
          const file = new File([blob], `campus-runner-${summary.score}.png`, {
            type: 'image/png',
          });
          if (navigator.canShare?.({ files: [file] })) {
            await navigator.share({ title: 'Campus Runner', text: shareText, files: [file] });
            return;
          }
        }
        await navigator.share({ title: 'Campus Runner', text: shareText });
        return;
      }
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
        setCopiedMsg('Score text copied!');
        window.setTimeout(() => setCopiedMsg(null), 2200);
      } else {
        handleDownload();
      }
    } catch {
      // user cancelled share sheet
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="score-card-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-slate-950 p-5 shadow-2xl">
        <div className="flex items-center justify-between pb-3">
          <div>
            <h2 id="score-card-title" className="font-display text-lg font-extrabold text-white">
              Share Your Score
            </h2>
            <p className="text-xs text-slate-400">Ready to post or send to friends</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close score card"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-slate-900 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-hidden rounded-xl border border-white/10 bg-slate-900">
          <canvas
            ref={canvasRef}
            className="block w-full h-auto aspect-square"
            aria-label={`Score card showing ${summary.score} points`}
          />
        </div>

        {copiedMsg && (
          <div className="mt-2.5 text-center text-xs font-bold text-emerald-300">
            {copiedMsg}
          </div>
        )}

        <div className="mt-4 flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownload}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-slate-900 px-4 py-3 font-display text-sm font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Download PNG
          </button>
          <button
            type="button"
            onClick={() => void handleShare()}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 font-display text-sm font-extrabold text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            Share
          </button>
        </div>
      </div>
    </div>
  );
}
