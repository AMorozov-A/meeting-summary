"use client"

import { AlertDialog } from "@base-ui/react/alert-dialog"
import { Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"

export function DeleteMeetingDialog({
  open,
  meetingTitle,
  onOpenChange,
  onConfirm,
}: {
  open: boolean
  meetingTitle: string
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 bg-foreground/20 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <AlertDialog.Popup className="fixed top-1/2 left-1/2 flex w-[min(28rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-5 rounded-xl bg-card p-5 text-card-foreground ring-1 ring-foreground/10 transition-[scale,opacity] duration-150 data-ending-style:scale-[0.98] data-ending-style:opacity-0 data-starting-style:scale-[0.98] data-starting-style:opacity-0">
          <div className="flex flex-col gap-2">
            <AlertDialog.Title className="text-lg font-medium text-foreground">
              Удалить встречу?
            </AlertDialog.Title>
            <AlertDialog.Description className="text-sm leading-6 text-muted-foreground">
              «{meetingTitle}» исчезнет из списка на этом устройстве. Это
              действие нельзя отменить.
            </AlertDialog.Description>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <AlertDialog.Close
              render={<Button type="button" variant="outline" className="h-10 px-4" />}
            >
              Отмена
            </AlertDialog.Close>
            <Button
              type="button"
              variant="destructive"
              className="h-10 px-4"
              onClick={onConfirm}
            >
              <Trash2 data-icon="inline-start" />
              Удалить
            </Button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
