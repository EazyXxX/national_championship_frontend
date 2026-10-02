import { describe, expect, it } from "vitest";

import { buildProfileMetaItems } from "./buildProfileMetaItems";

const emailItem = (items: ReturnType<typeof buildProfileMetaItems>) =>
  items.find((item) => item.id === "email");

describe("buildProfileMetaItems", () => {
  it("без email строки «Email» нет — публичный профиль почту не отдаёт", () => {
    // Публичная ручка `/users/:id/profile` не содержит email (152-ФЗ),
    // поэтому строки «Email» нет вовсе — заголовка без значения не бывает.
    const items = buildProfileMetaItems({}, false);

    expect(emailItem(items)).toBeUndefined();
    expect(items.map((item) => item.id)).toEqual(["id-doc"]);
  });

  it("email из админской ручки показывается со статусом подтверждения", () => {
    const verified = emailItem(
      buildProfileMetaItems({ email: "a@t.local", emailVerified: true }, false),
    );
    const pending = emailItem(
      buildProfileMetaItems(
        { email: "b@t.local", emailVerified: false },
        false,
      ),
    );

    expect(verified).toMatchObject({
      label: "Email",
      value: "a@t.local",
      status: { kind: "success", label: "подтверждён" },
    });
    expect(pending).toMatchObject({
      value: "b@t.local",
      status: { kind: "warning", label: "не подтверждён" },
    });
  });

  it("без признака подтверждения статус не выдумывается", () => {
    const item = emailItem(
      buildProfileMetaItems({ email: "c@t.local" }, false),
    );

    expect(item?.value).toBe("c@t.local");
    expect(item?.status).toBeUndefined();
  });

  it("строка документа отражает наличие файла", () => {
    const [withDoc] = buildProfileMetaItems({}, true);
    const [withoutDoc] = buildProfileMetaItems({}, false);

    expect(withDoc.status).toEqual({ kind: "success", label: "загружен" });
    expect(withoutDoc.status).toEqual({
      kind: "warning",
      label: "не загружен",
    });
  });
});
