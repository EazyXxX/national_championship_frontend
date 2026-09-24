"use client";

import { toast, type ExternalToast } from "sonner";

type NotifyOptions = Pick<
  ExternalToast,
  "description" | "duration" | "position"
>;

export const notify = {
  success(message: string, options?: NotifyOptions) {
    return toast.success(message, options);
  },
  error(message: string, options?: NotifyOptions) {
    return toast.error(message, options);
  },
  info(message: string, options?: NotifyOptions) {
    return toast.info(message, options);
  },
  warning(message: string, options?: NotifyOptions) {
    return toast.warning(message, options);
  },
};
