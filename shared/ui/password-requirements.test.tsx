import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  PasswordRequirements,
  passwordRequirementState,
} from "./password-requirements";

describe("passwordRequirementState", () => {
  it("длина 8+, в пределах байт и не-словарный пароль — все требования выполнены", () => {
    expect(passwordRequirementState("Кв0-Nedvizhimost")).toEqual({
      minLength: true,
      underByteLimit: true,
      notCommon: true,
    });
  });

  it("короткий пароль не выполняет требование длины", () => {
    expect(passwordRequirementState("Ab1!ab1").minLength).toBe(false);
  });

  it("словарный пароль не выполняет требование словаря", () => {
    expect(passwordRequirementState("qwerty123").notCommon).toBe(false);
  });

  it("пароль длиннее 72 байт не выполняет требование по байтам", () => {
    // 37 русских букв = 74 байта: bcrypt обрежет хвост, поэтому требование
    // не выполнено, хотя длина в символах достаточная.
    expect(passwordRequirementState("я".repeat(37)).underByteLimit).toBe(false);
  });

  it("пустой пароль: ни один пункт не выполнен", () => {
    // Пустая строка формально проходит и по байтам (0 <= 72), и по словарю,
    // но до первого символа чек-лист не должен выглядеть выполненным.
    expect(passwordRequirementState("")).toEqual({
      minLength: false,
      underByteLimit: false,
      notCommon: false,
    });
  });

  it("словарная проверка нормализует пунктуацию и регистр", () => {
    expect(passwordRequirementState("Password1!").notCommon).toBe(false);
  });
});

describe("PasswordRequirements — чек-лист под полем пароля", () => {
  it("пустой пароль: ни один пункт не горит выполненным, словарный — с формулировкой-подсказкой", () => {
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

  it("достаточный, не-словарный пароль: все пункты выполнены", () => {
    render(<PasswordRequirements password="N3bo-Sinee-Delo" />);

    const met = screen
      .getAllByRole("listitem")
      .filter((li) => li.dataset.met === "true");
    expect(met).toHaveLength(3);
    expect(met[0]).toHaveTextContent("Не менее 8 символов");
    expect(met[1]).toHaveTextContent("Не длиннее 72 байт");
    expect(met[2]).toHaveTextContent(
      "Не из списка распространённых (проверим и по базам утечек)",
    );
  });

  it("пароль длиннее 72 байт не проходит пункт про байты", () => {
    // 37 русских букв = 74 байта: bcrypt обрежет хвост, поэтому пункт активен.
    render(<PasswordRequirements password={"я".repeat(37)} />);

    expect(
      screen
        .getByText(/Не длиннее 72 байт/)
        .closest("li")
        ?.getAttribute("data-met"),
    ).toBe("false");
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
    ).toEqual([
      "Не менее 8 символов",
      "Не длиннее 72 байт (примерно 36 русских символов)",
    ]);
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
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("дополнительный className пробрасывается на корневой ul", () => {
    render(<PasswordRequirements password="" className="mt-2" />);
    expect(screen.getByRole("list")).toHaveClass("mt-2");
  });
});
