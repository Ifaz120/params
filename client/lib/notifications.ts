
import { toast } from "sonner";

export const notify = {
  // An optional action adds a button to the toast (for example "Undo").
  success(message: string, action?: { label: string; onClick: () => void }) {
    toast.success(message, action ? { action } : undefined);
  },

  error(message: string) {
    toast.error(message);
  },

  info(message: string) {
    toast.info(message);
  },

  loading(message: string) {
    return toast.loading(message);
  },

  dismiss(id?: string | number) {
    toast.dismiss(id);
  },
};
