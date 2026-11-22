import React, { useRef, useEffect } from 'react';
import { Idea } from '../types';
import { useSwipeGesture, SwipeDirection } from '../hooks/useSwipeGesture';
import { Check, X, Tag, Lightbulb, Target, ExternalLink } from 'lucide-react';

export interface SwipeCardProps {
  idea: Idea;
  isTopCard?: boolean;
  onSwipe?: (direction: SwipeDirection) => void;
  onDragProgress?: (progress: number, dx: number) => void;
  threshold?: number;
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
  showActions?: boolean;
}

/**
 * Holographic swipe card with dynamic 60fps CSS transform,
 * directional glow feedback (jade = like, rose = pass), stamp indicators,
 * and accessible action buttons.
 */
export const SwipeCard: React.FC<SwipeCardProps> = ({
  idea,
  isTopCard = true,
  onSwipe,
  onDragProgress,
  threshold = 100,
  disabled = false,
  className = '',
  style: externalStyle,
  showActions = true,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);

  const {
    dx,
    isDragging,
    isAnimating,
    glowIntensity,
    glowColor,
    triggerSwipe,
    bind,
    style: gestureStyle,
  } = useSwipeGesture({
    threshold,
    disabled: !isTopCard || disabled,
    onSwipe,
    onDragProgress: isTopCard ? onDragProgress : undefined,
  });

  // Keyboard navigation for active top card
  useEffect(() => {
    if (!isTopCard || disabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept when user is typing in an input or textarea
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        triggerSwipe('pass');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        triggerSwipe('like');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isTopCard, disabled, triggerSwipe]);

  // Compute dynamic glow border and box shadow (Linear/Raycast hairline + subtle elevation)
  let dynamicBorderColor = 'rgba(255, 255, 255, 0.09)';
  let dynamicBoxShadow = 'inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 16px 40px -8px rgba(0, 0, 0, 0.75)';

  if (isTopCard && glowColor === 'jade') {
    dynamicBorderColor = `rgba(76, 195, 138, ${0.35 + glowIntensity * 0.65})`;
    dynamicBoxShadow = `0 0 ${12 + glowIntensity * 24}px rgba(76, 195, 138, ${0.2 + glowIntensity * 0.4}), inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 16px 40px -8px rgba(0, 0, 0, 0.85)`;
  } else if (isTopCard && glowColor === 'rose') {
    dynamicBorderColor = `rgba(244, 63, 94, ${0.35 + glowIntensity * 0.65})`;
    dynamicBoxShadow = `0 0 ${12 + glowIntensity * 24}px rgba(244, 63, 94, ${0.2 + glowIntensity * 0.45}), inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 16px 40px -8px rgba(0, 0, 0, 0.85)`;
  }

  // Merged inline styles
  const mergedStyle: React.CSSProperties = {
    ...(isTopCard ? gestureStyle : externalStyle),
    borderColor: dynamicBorderColor,
    boxShadow: dynamicBoxShadow,
    ...(isTopCard ? externalStyle : {}),
    ...(isTopCard ? gestureStyle : {}),
  };

  // Stamp opacities
  const matchOpacity = isTopCard && glowColor === 'jade' ? Math.min(1, Math.max(0, (dx - 15) / (threshold * 0.7))) : 0;
  const passOpacity = isTopCard && glowColor === 'rose' ? Math.min(1, Math.max(0, (-dx - 15) / (threshold * 0.7))) : 0;

  return (
    <div
      ref={cardRef}
      data-testid="swipe-card"
      data-card-id={idea.id}
      data-dragging={isDragging ? 'true' : 'false'}
      tabIndex={isTopCard ? 0 : -1}
      aria-label={`Idea card: ${idea.title}`}
      className={`relative w-full max-w-md rounded-2xl p-6 bg-gradient-to-b from-[#18191d] via-[#121316] to-[#0c0d0f] border text-mint transition-colors select-none ${className}`}
      style={mergedStyle}
      {...(isTopCard ? bind : {})}
    >
      {/* Subtle Linear top-right ambient sheen */}
      <div
        className="absolute top-0 right-0 w-44 h-44 rounded-tr-2xl pointer-events-none opacity-35"
        style={{
          background: 'radial-gradient(circle at top right, rgba(94, 106, 210, 0.25), transparent 70%)',
        }}
      />

      {/* MATCH stamp indicator (Distinct Success Green) */}
      <div
        data-testid="stamp-match"
        className="absolute top-6 left-6 z-20 pointer-events-none px-3.5 py-1 rounded-lg border-2 border-[#4cc38a] bg-obsidian/85 text-[#4cc38a] font-black tracking-widest text-lg uppercase transform -rotate-12 transition-opacity"
        style={{
          opacity: matchOpacity,
          willChange: 'opacity, transform',
        }}
      >
        MATCH
      </div>

      {/* PASS stamp indicator (Rose) */}
      <div
        data-testid="stamp-pass"
        className="absolute top-6 right-6 z-20 pointer-events-none px-3.5 py-1 rounded-lg border-2 border-rose bg-obsidian/80 text-rose font-black tracking-widest text-lg uppercase shadow-rose-glow transform rotate-12 transition-opacity"
        style={{
          opacity: passOpacity,
          willChange: 'opacity, transform',
        }}
      >
        PASS
      </div>

      {/* Card Header: Code Badge & Category */}
      <div className="flex items-center justify-between gap-2 mb-4">
        <span
          data-testid="idea-code-badge"
          className="font-mono-tabular text-xs font-semibold px-2.5 py-1 rounded-md bg-well text-jade border border-jade/30 tracking-wide"
        >
          {idea.code || 'IDEA'}
        </span>

        <div className="flex items-center gap-1.5 text-xs text-mint/80 bg-surface/90 px-2.5 py-1 rounded-full border border-jade/20">
          <Tag className="w-3 h-3 text-jade" />
          <span>{idea.category || 'General'}</span>
        </div>
      </div>

      {/* Title */}
      <h3 className="text-xl sm:text-2xl font-bold text-mint-ivory tracking-tight mb-3 line-clamp-2">
        {idea.title}
      </h3>

      {/* One-Liner */}
      <p className="text-sm sm:text-base text-mint/90 leading-relaxed font-normal mb-5">
        {idea.oneLiner}
      </p>

      {/* Problem Statement if available */}
      {idea.problemStatement && (
        <div className="mb-3.5 p-3 rounded-xl bg-obsidian/50 border border-white/[0.06] text-xs text-mint/80 leading-relaxed">
          <div className="flex items-center gap-1.5 font-semibold text-mint-ivory mb-1">
            <Lightbulb className="w-3.5 h-3.5 text-jade-muted" />
            <span>Problem</span>
          </div>
          <p>{idea.problemStatement}</p>
        </div>
      )}

      {/* Target Audience if available */}
      {idea.targetAudience && (
        <div className="mb-4 p-3 rounded-xl bg-obsidian/50 border border-white/[0.06] text-xs text-mint/80 leading-relaxed">
          <div className="flex items-center gap-1.5 font-semibold text-mint-ivory mb-1">
            <Target className="w-3.5 h-3.5 text-cyan-accent" />
            <span>Target Audience</span>
          </div>
          <p>{idea.targetAudience}</p>
        </div>
      )}

      {/* Further Read / Listen if available */}
      {idea.furtherRead && (
        <a
          href={idea.furtherRead.startsWith('http') ? idea.furtherRead : `https://${idea.furtherRead}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-jade hover:underline"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>Further Read / Listen</span>
        </a>
      )}

      {/* Accessible Action Buttons */}
      {showActions && isTopCard && (
        <div className="mt-6 pt-4 border-t border-jade/15 flex items-center justify-between gap-3">
          <button
            type="button"
            data-testid="swipe-pass-button"
            aria-label={`Pass on ${idea.title}`}
            disabled={disabled || isAnimating}
            onClick={(e) => {
              e.stopPropagation();
              triggerSwipe('pass');
            }}
            className="flex-1 inline-flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl border border-rose/25 bg-rose/10 hover:bg-rose/20 text-rose font-medium text-sm transition-all focus:outline-none focus:ring-2 focus:ring-rose/40 disabled:opacity-50 cursor-pointer active:scale-95"
          >
            <span className="inline-flex items-center gap-2">
              <X className="w-4 h-4" />
              <span>Pass</span>
            </span>
            <kbd className="kbd-cap hidden sm:inline-flex text-rose/80 border-rose/30">←</kbd>
          </button>

          <button
            type="button"
            data-testid="swipe-like-button"
            aria-label={`Match with ${idea.title}`}
            disabled={disabled || isAnimating}
            onClick={(e) => {
              e.stopPropagation();
              triggerSwipe('like');
            }}
            className="flex-1 inline-flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl border border-jade/35 bg-jade/15 hover:bg-jade/25 text-jade font-semibold text-sm transition-all focus:outline-none focus:ring-2 focus:ring-jade/50 shadow-jade-glow disabled:opacity-50 cursor-pointer active:scale-95"
          >
            <span className="inline-flex items-center gap-2">
              <Check className="w-4 h-4" />
              <span>Match</span>
            </span>
            <kbd className="kbd-cap hidden sm:inline-flex text-jade border-jade/40">→</kbd>
          </button>
        </div>
      )}
    </div>
  );
};
