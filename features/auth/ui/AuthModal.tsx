"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/shared/lib/auth";
import { Modal } from "@/shared/ui/modal";
import AuthForm from "./AuthForm";
import ForgotPasswordDialog from "./ForgotPasswordDialog";
import { useAuthModalStore } from "../model/authModal.store";
import { accountHref } from "../model/safeNextPath";
import { AUTH_DIALOG_CLASS } from "./authDialogClass";

export function AuthModal() {
  const router = useRouter();
  const isOpen = useAuthModalStore((s) => s.isOpen);
  const title = useAuthModalStore((s) => s.title);
  const close = useAuthModalStore((s) => s.close);
  const isAuthorized = useAuthStore((s) => s.isAuthorized);
  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");

  useEffect(() => {
    if (isAuthorized) close();
  }, [isAuthorized, close]);

  return (
    <>
      <Modal
        open={isOpen}
        onOpenChange={(open) => {
          if (!open) close();
        }}
        title={title}
        contentClassName={AUTH_DIALOG_CLASS}
        pinEnd
      >
        <AuthForm
          fillHeight
          onForgotPassword={(email) => {
            setForgotEmail(email);
            close();
            window.setTimeout(() => setIsForgotOpen(true), 280);
          }}
          onSignUp={() => {
            const next = useAuthModalStore.getState().next;
            router.push(accountHref(next));
          }}
          onSignIn={() => {
            useAuthModalStore.getState().onSignIn?.();
          }}
        />
      </Modal>
      <ForgotPasswordDialog
        open={isForgotOpen}
        email={forgotEmail}
        onOpenChange={setIsForgotOpen}
      />
    </>
  );
}
