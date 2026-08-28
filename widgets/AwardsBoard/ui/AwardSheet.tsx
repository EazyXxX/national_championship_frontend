"use client";

import { useLayoutEffect, useRef, useState } from "react";
import {
  awardHeadline,
  documentKindTitle,
  type AwardDocumentModel,
} from "../lib/awardDocuments";

export function AwardSheet({ doc }: { doc: AwardDocumentModel }) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const isDiploma = doc.kind === "diploma";
  const accent = isDiploma ? "#b45309" : "#b91c1c";
  const border = isDiploma ? "#92400e" : "#7f1d1d";
  const outline = isDiploma ? "#fbbf24" : "#fde68a";
  const u = box.w / 100;
  const v = box.h / 100;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className="relative h-full w-full overflow-hidden bg-white text-neutral-900"
      style={{ fontFamily: '"Times New Roman", Times, serif' }}
    >
      {box.w > 0 ? (
        <>
          <div
            className="absolute"
            style={{
              inset: "2.9%",
              border: `${1.05 * u}px solid ${outline}`,
            }}
          />
          <div
            className="absolute"
            style={{
              inset: "4.7%",
              border: `${0.35 * u}px solid ${border}`,
            }}
          />
          <div
            className="absolute flex flex-col items-center text-center"
            style={{ top: "13.5%", right: "8%", bottom: "14%", left: "8%" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/pankr_logo.png"
              alt=""
              className="w-auto object-contain"
              style={{ height: 8.9 * v, marginBottom: 2.2 * v }}
            />
            <p
              className="uppercase"
              style={{
                color: "#7f1d1d",
                fontSize: 1.03 * u,
                letterSpacing: "0.28em",
                margin: `0 0 ${2.4 * v}px`,
              }}
            >
              Федерация панкратиона
            </p>
            <h1
              className="font-bold uppercase"
              style={{
                color: accent,
                fontSize: 3.65 * u,
                letterSpacing: "0.18em",
                lineHeight: 1.1,
                margin: `0 0 ${2.4 * v}px`,
              }}
            >
              {documentKindTitle(doc.kind)}
            </h1>
            <p className="italic" style={{ fontSize: 1.6 * u }}>
              Награждается
            </p>
            <p
              className="font-bold"
              style={{ fontSize: 2.74 * u, marginTop: 1.5 * v }}
            >
              {doc.athleteName}
            </p>
            {doc.organization ? (
              <p
                className="text-neutral-600"
                style={{ fontSize: 1.37 * u, marginTop: 0.6 * v }}
              >
                {doc.organization}
              </p>
            ) : null}
            <p
              className="font-semibold"
              style={{ fontSize: 1.94 * u, marginTop: 2.4 * v }}
            >
              {awardHeadline(doc)}
            </p>
            <p style={{ fontSize: 1.6 * u, marginTop: 1.8 * v }}>
              {doc.eventTitle}
            </p>
            <p
              className="text-neutral-700"
              style={{ fontSize: 1.25 * u, marginTop: 0.8 * v }}
            >
              {doc.disciplineTitle} · {doc.categoryLabel}
            </p>
          </div>
          <div
            className="absolute flex justify-between"
            style={{
              right: "6.8%",
              bottom: "9.7%",
              left: "6.8%",
              fontSize: 1.25 * u,
            }}
          >
            <span>{doc.eventLocation}</span>
            <span>{doc.eventDate}</span>
          </div>
        </>
      ) : null}
    </div>
  );
}
