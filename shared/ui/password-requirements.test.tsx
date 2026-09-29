import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  PasswordRequirements,
  passwordRequirementState,
} from "./password-requirements";

describe("passwordRequirementState", () => {
  it("длина 8+ и не-словарный пароль выполнены", () => {
    expect(passwordRequirementState("Кв0-Nedvizhimost")).toEqual({
      minLength: true,
      notCommon: true,
    });
  });

  it("короткий пароль не выполняет требование длины", () => {
    expect(passwordRequirementState("Ab1!ab1").minLength).toBe(false);
  });

  it("словарный пароль не выполняет требование словаря", () => {
    expect(passwordRequirementState("qwerty123").notCommon).toBe(false);
  });

  it("пустой пароль: длина не выполнена, словарь ещё не проверяется", () => {
    // notCommon = false при пустом вводе, чтобы пункт не горел «выполнено»
    // до того, как пользователь начал печатать.
    expect(passwordRequirementState("")).toEqual({
      minLength: false,
      notCommon: false,
    });
  });

  it("словарная проверка нормализует пунктуацию и регистр", () => {
    expect(passwordRequirementState("Password1!").notCommon).toBe(false);
  });
});

describe("PasswordRequirements — чек-лист под полем пароля", () => {
  it("пустой пароль: оба пункта активны, словарный — с формулировкой-подсказкой", () => {
    render(<PasswordRequirements password="" />);

    expect(screen.getByText("Не менее 8 символов")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Не из списка распространённых (проверим и по базам утечек)",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("listitem").filter((li) => li.dataset.met === "true"),
    ).toHaveLength(0);
  });

  it("достаточный, не-словарный пароль: оба пункта выполнены", () => {
    render(<PasswordRequirements password="N3bo-Sinee-Delo" />);

    const met = screen
      .getAllByRole("listitem")
      .filter((li) => li.dataset.met === "true");
    expect(met).toHaveLength(2);
    expect(met[0]).toHaveTextContent("Не менее 8 символов");
    expect(met[1]).toHaveTextContent(
      "Не из списка распространённых (проверим и по базам утечек)",
    );
  });

  it("словарный пароль достаточной длины: словарный пункт меняет текст и остаётся активным", () => {
    render(<PasswordRequirements password="qwerty123" />);

    const [lengthItem] = screen
      .getAllByRole("listitem")
      .filter((li) => li.dataset.met === "true");
    expect(lengthItem).toHaveTextContent("Не менее 8 символов");
    expect(
      screen.getByText("Слишком распространённый пароль — придумайте другой"),
    ).toBeInTheDocument();
  });

  it("длина выполнена, словарный пункт — подсказка, а не блокер", () => {
    // Локальная копия словаря подсказывает, но не блокирует: финальное
    // решение за бэкендом
    render(<PasswordRequirements password="пароль123" />);

    expect(
      screen
        .getAllByRole("listitem")
        .filter((li) => li.dataset.met === "true")
        .map((li) => li.textContent),
    ).toEqual(["Не менее 8 символов"]);
    expect(
      screen.getByText("Слишком распространённый пароль — придумайте другой"),
    ).toBeInTheDocument();
  });

  it("короткий не-словарный пароль: не выполнена только длина", () => {
    render(<PasswordRequirements password="Ab1!ab1" />);

    expect(
      screen
        .getByText(/Не менее 8 символов/)
        .closest("li")
        ?.getAttribute("data-met"),
    ).toBe("false");
    expect(
      screen
        .getByText("Не из списка распространённых (проверим и по базам утечек)")
        .closest("li")
        ?.getAttribute("data-met"),
    ).toBe("true");
  });

  it("рендерится как список с ролью list", () => {
    render(<PasswordRequirements password="N3bo-Sinee-Delo" />);
    expect(screen.getByRole("list")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("дополнительный className пробрасывается на корневой ul", () => {
    render(<PasswordRequirements password="" className="mt-2" />);
    expect(screen.getByRole("list")).toHaveClass("mt-2");
  });
});
