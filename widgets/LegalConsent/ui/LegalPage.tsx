"use client";

import { ArrowUpRight, Download } from "lucide-react";
import { useEffect } from "react";
import { PAGE_SHELL_CLASS } from "@/shared/config/layout";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";
import {
  LegalOutline,
  PERSONAL_DATA_CONSENT_TEXT,
  PERSONAL_DATA_POLICY,
  formatPolicyVersion,
} from "../model/legalSections";

/** Официальное опубликование текста 152-ФЗ «О персональных данных». */
export const FZ_152_OFFICIAL_URL = "http://www.kremlin.ru/acts/bank/24154";

/**
 * PDF-файл политики в `public/`. Файл выкладывает оператор вручную
 * (подписанная редакция); сейчас там тестовая заглушка.
 */
export const POLICY_PDF_URL = "/policy.pdf";

/**
 * Экран `/legal`: полный текст политики обработки персональных данных
 * (152-ФЗ). Информационная страница без действий: только текст политики,
 * реквизиты оператора и блок «Документы» внизу.
 */
export function LegalPage() {
  // App Router игнорирует якорь при первичной загрузке страницы (страница
  // остаётся наверху), поэтому прокручиваем к разделу сами после монтирования.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);

  return (
    // Верхний отступ вдвое меньше стандартного (py-6/8/10 → pt-3/4/5):
    // политика — текстовый документ, шапка важнее воздуха над ней.
    <div className={cn(PAGE_SHELL_CLASS, "space-y-6 pt-3 sm:pt-4 lg:pt-5")}>
      <header>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Обработка персональных данных
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          {PERSONAL_DATA_CONSENT_TEXT}
        </p>
      </header>

      <div className="max-w-3xl space-y-5 sm:space-y-6">
        {PERSONAL_DATA_POLICY.map((section) => (
          <LegalOutline
            key={section.title}
            title={section.title}
            items={section.items}
          />
        ))}

        {/*
          Блок «Документы»: внешний закон и наша политика — разные типы
          документов, поэтому каждый в своей карточке. У закона действие —
          текстовая ссылка на официальный источник, у политики — скачивание
          подписанного PDF (единственная кнопка блока, главный CTA).
        */}
        <section
          aria-labelledby="legal-documents-title"
          className="border-t border-border pt-4"
        >
          <h2
            id="legal-documents-title"
            className="text-lg font-semibold tracking-tight sm:text-xl"
          >
            Документы
          </h2>

          <div className="mt-3 grid gap-3 sm:mt-4 sm:gap-4">
            {/* Внешний нормативный акт: только чтение по внешней ссылке. */}
            <div className="rounded-lg border border-border p-4 sm:p-5">
              <p className="text-sm font-medium text-foreground sm:text-base">
                Федеральный закон от 27.07.2006 № 152-ФЗ
                <br />
                «О персональных данных»
              </p>
              <a
                href={FZ_152_OFFICIAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-sm text-muted-foreground underline underline-offset-2 transition-colors hover:text-primary"
              >
                Официальный текст
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
              </a>
            </div>

            {/* Наш документ: подписанная редакция политики, PDF для скачивания. */}
            <div className="rounded-lg border border-border p-4 sm:p-5">
              <p className="text-sm font-medium text-foreground sm:text-base">
                Политика обработки персональных данных
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                PDF · редакция от {formatPolicyVersion()}
              </p>
              <Button asChild className="mt-3 h-11 w-full sm:h-9 sm:w-auto">
                <a href={POLICY_PDF_URL} download>
                  <Download className="h-4 w-4" />
                  Скачать PDF
                </a>
              </Button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default LegalPage;
