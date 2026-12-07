"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { MathText } from "@/components/MathText";
import { ConfidencePanel } from "./ConfidencePanel";
import { cn } from "@/lib/utils";
import type { Question, AnswerState } from "@/types";

interface QuestionCardProps {
  question: Question;
  index: number;
  answerState: AnswerState;
  onSelectOption?: (index: number) => void;
  onSelectConfidence?: (report: AnswerState['selfReport']) => void;
  isReview?: boolean;
}

export function QuestionCard({
  question,
  index,
  answerState,
  onSelectOption,
  onSelectConfidence,
  isReview = false,
}: QuestionCardProps) {
  const diffColors = {
    easy: "bg-success/20 text-success-foreground border-success/30",
    medium: "bg-warning/20 text-warning-foreground border-warning/30",
    hard: "bg-danger/20 text-danger-foreground border-danger/30",
  };

  // --- Lightbox state ---
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, posX: 0, posY: 0 });

  // --- Pinch to zoom refs for mobile ---
  const pinchRef = useRef<{ dist: number; scale: number } | null>(null);
  const singleTouchRef = useRef<{ x: number; y: number; posX: number; posY: number } | null>(null);

  const openLightbox = () => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
    setIsLightboxOpen(true);
  };

  const closeLightbox = useCallback(() => {
    setIsLightboxOpen(false);
    setScale(1);
    setPosition({ x: 0, y: 0 });
  }, []);

  // Close on Esc + lock body scroll + keyboard zoom
  useEffect(() => {
    if (!isLightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "+" || e.key === "=") setScale((s) => Math.min(4, s + 0.25));
      if (e.key === "-") setScale((s) => Math.max(1, s - 0.25));
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [isLightboxOpen, closeLightbox]);

  const zoomIn = () => setScale((s) => Math.min(4, s + 0.5));
  const zoomOut = () => {
    setScale((s) => {
      const next = Math.max(1, s - 0.5);
      if (next === 1) setPosition({ x: 0, y: 0 });
      return next;
    });
  };
  const resetZoom = () => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  };

  // Wheel to zoom (desktop)
  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (e.deltaY < 0) zoomIn();
    else zoomOut();
  };

  // Drag to pan with mouse (desktop)
  const onMouseDown = (e: React.MouseEvent) => {
    if (scale === 1) return;
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, posX: position.x, posY: position.y };
  };
  const onMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPosition({
      x: dragStart.current.posX + (e.clientX - dragStart.current.x),
      y: dragStart.current.posY + (e.clientY - dragStart.current.y),
    });
  };
  const onMouseUp = () => setIsDragging(false);

  // --- Pinch to zoom (mobile) ---
// --- Pinch to zoom (mobile) ---
const getPinchDist = (touches: React.TouchList) => {
  const t1 = touches[0];
  const t2 = touches[1];
  if (!t1 || !t2) return 0;
  return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
};

const handleTouchStart = (e: React.TouchEvent) => {
  if (e.touches.length === 2) {
    pinchRef.current = { dist: getPinchDist(e.touches), scale };
    singleTouchRef.current = null;
  } else if (e.touches.length === 1 && scale > 1) {
    const touch = e.touches[0];
    if (!touch) return;
    singleTouchRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      posX: position.x,
      posY: position.y,
    };
  }
};

const handleTouchMove = (e: React.TouchEvent) => {
  if (e.touches.length === 2 && pinchRef.current) {
    e.preventDefault();
    const newDist = getPinchDist(e.touches);
    if (newDist === 0) return;
    const newScale = Math.min(
      4,
      Math.max(1, pinchRef.current.scale * (newDist / pinchRef.current.dist))
    );
    setScale(newScale);
    if (newScale === 1) setPosition({ x: 0, y: 0 });
  } else if (e.touches.length === 1 && singleTouchRef.current) {
    e.preventDefault();
    const touch = e.touches[0];
    if (!touch) return;
    setPosition({
      x: singleTouchRef.current.posX + (touch.clientX - singleTouchRef.current.x),
      y: singleTouchRef.current.posY + (touch.clientY - singleTouchRef.current.y),
    });
  }
};

  const handleTouchEnd = () => {
    pinchRef.current = null;
    singleTouchRef.current = null;
  };

  return (
    <div className="panel">
      <div className="mb-4 flex flex-wrap items-center gap-3 text-sm text-muted-foreground border-b pb-3">
        <span className="font-bold text-foreground">Q {index + 1}</span>
        <span>•</span>
        <span className={cn("rounded-full border px-2 py-0.5 text-xs font-semibold capitalize", diffColors[question.difficulty])}>
          {question.difficulty}
        </span>
        <span className='ml-auto'>[ {question.year} ]</span>
      </div>

      <div className="text-lg leading-relaxed mb-6 whitespace-pre-wrap">
        <MathText>{question.question}</MathText>
      </div>

      {question.imageUrl && (
        <>
          {/* Thumbnail - clickable */}
          <button
            type="button"
            onClick={openLightbox}
            className="pyq-figure mb-6 block w-full cursor-zoom-in group"
            data-ratio="16:9"
            title="Click to zoom"
            aria-label="Click image to zoom"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={question.imageUrl}
              loading="lazy"
              alt={question.id}
              className="pointer-events-none"
            />
            <span className="mt-1 block text-center text-xs text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
              Click to zoom 🔍
            </span>
          </button>

          {/* Lightbox Modal */}
          {isLightboxOpen && (
            <div
              className="fixed inset-0 z-100 flex flex-col bg-black/90"
              onClick={closeLightbox}
              role="dialog"
              aria-modal="true"
              aria-label="Image zoom view"
            >
              {/* Top bar */}
              <div
                className="flex items-center justify-between px-4 py-3 text-white"
                onClick={(e) => e.stopPropagation()}
              >
                <span className="text-sm text-white/70">Q {index + 1} • Pinch to zoom • Drag to move • Esc to close</span>
                <div className="flex items-center gap-2">
                  <button onClick={zoomOut} className="h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 text-lg font-bold" aria-label="Zoom out">−</button>
                  <span className="min-w- text-center text-sm">{Math.round(scale * 100)}%</span>
                  <button onClick={zoomIn} className="h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 text-lg font-bold" aria-label="Zoom in">+</button>
                  <button onClick={resetZoom} className="rounded-full bg-white/10 hover:bg-white/20 px-3 py-2 text-xs">Reset</button>
                  <button onClick={closeLightbox} className="ml-2 h-9 w-9 rounded-full bg-white text-black font-bold" aria-label="Close">✕</button>
                </div>
              </div>

              {/* Image area */}
              <div
                className="flex flex-1 items-center justify-center overflow-hidden p-4"
                onClick={closeLightbox}
                onWheel={onWheel}
                onMouseDown={onMouseDown}
                onMouseMove={onMouseMove}
                onMouseUp={onMouseUp}
                onMouseLeave={onMouseUp}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                style={{ touchAction: "none" }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={question.imageUrl}
                  alt={question.id}
                  draggable={false}
                  onClick={(e) => e.stopPropagation()}
                  onDoubleClick={resetZoom}
                  className="max-h-full max-w-full bg-white rounded-lg object-contain select-none"
                  style={{
                    transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
                    cursor: scale > 1 ? (isDragging ? "grabbing" : "grab") : "zoom-in",
                    touchAction: "none",
                  }}
                />
              </div>

              {/* Bottom hint for mobile */}
              <div className="pb-4 text-center text-xs text-white/60">
                Pinch with 2 fingers to zoom • 1 finger to move • Double-tap image to reset
              </div>
            </div>
          )}
        </>
      )}

      <div className="space-y-3">
        {question.options.map((opt, i) => {
          const isSelected = answerState.selectedOption === i;
          const isCorrectOption = question.correctOption === i;
          let optionClass = "border-border bg-card";
          let indicatorClass = "border-muted-foreground text-muted-foreground";
          if (isReview) {
            if (isCorrectOption) {
              optionClass = "border-success-solid bg-success/10";
              indicatorClass = "border-success-solid bg-success text-success-foreground";
            } else if (isSelected) {
              optionClass = "border-destructive bg-danger/10";
              indicatorClass = "border-destructive bg-destructive text-destructive-foreground";
            }
          } else {
            if (isSelected) {
              optionClass = "border-primary bg-primary/5 ring-1 ring-primary";
              indicatorClass = "border-primary bg-primary text-primary-foreground";
            }
          }
          return (
            <button
              key={i}
              type="button"
              disabled={isReview}
              onClick={() => onSelectOption?.(i)}
              className={cn(
                "flex w-full items-start gap-3 rounded-lg border p-4 text-left transition-colors",
                !isReview && "hover:bg-accent",
                optionClass
              )}
            >
              <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold", indicatorClass)}>
                {String.fromCharCode(65 + i)}
              </span>
              <div className="flex-1 pt-0.5">
                <MathText>{opt}</MathText>
              </div>
            </button>
          );
        })}
      </div>

      {!isReview && answerState.selectedOption !== null && onSelectConfidence && (
        <ConfidencePanel selfReport={answerState.selfReport} onChange={onSelectConfidence} />
      )}
    </div>
  );
}