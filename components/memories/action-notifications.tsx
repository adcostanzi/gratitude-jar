"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Notification = { title: string; description: string };
type Notify = (notification: Notification) => void;

const ActionNotificationContext = createContext<Notify | null>(null);

// Show a success message after editing or deleting.
export function MemoryActionNotifications({ children }: { children: ReactNode }) {
  const [notification, setNotification] = useState<Notification | null>(null);
  const notify = useCallback<Notify>((next) => setNotification(next), []);

  // Hide the message after a short time.
  useEffect(() => {
    if (!notification) return;
    const timer = window.setTimeout(() => setNotification(null), 2500);
    return () => window.clearTimeout(timer);
  }, [notification]);

  return (
    <ActionNotificationContext.Provider value={notify}>
      {children}
      <Dialog
        open={notification !== null}
        onOpenChange={(open) => { if (!open) setNotification(null); }}
      >
        <DialogContent className="max-w-sm text-center">
          <DialogHeader>
            <DialogTitle>{notification?.title ?? "Success"}</DialogTitle>
            <DialogDescription>{notification?.description ?? ""}</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </ActionNotificationContext.Provider>
  );
}

// Let other components show a success message.
export function useMemoryActionNotification(): Notify {
  const notify = useContext(ActionNotificationContext);
  if (!notify) throw new Error("Missing MemoryActionNotifications provider");
  return notify;
}
