import { useState } from 'react'
import { toast } from 'sonner'
import { AlertTriangle } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { bookingsApi } from '@renderer/admin/features/bookings/data/api'

type CancelBookingDialogProps = {
  bookingId: number
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export default function CancelBookingDialog({
  bookingId,
  open,
  onOpenChange,
  onSuccess
}: CancelBookingDialogProps) {
  const [submitting, setSubmitting] = useState(false)

  const handleCancel = async () => {
    try {
      setSubmitting(true)
      await bookingsApi.cancel(bookingId)
      toast.success('Hủy đặt phòng thành công!')
      onOpenChange(false)
      onSuccess()
    } catch (err) {
      console.error('Failed to cancel booking:', err)
      toast.error('Hủy đặt phòng thất bại. Hãy thử lại sau!')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="text-start">
          <div className="flex items-center gap-3 text-destructive mb-2">
            <div className="rounded-full bg-destructive/10 p-2">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <DialogTitle className="text-2xl font-bold">Xác nhận hủy đặt phòng</DialogTitle>
          </div>
          <DialogDescription className="text-sm text-muted-foreground pt-2">
            Quý khách có chắc chắn muốn hủy đơn đặt phòng này không? Hành động này sẽ hủy trạng thái
            giữ chỗ của phòng và không thể hoàn tác.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="gap-2 sm:gap-0 mt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
            Quay lại
          </Button>
          <Button variant="destructive" onClick={handleCancel} disabled={submitting}>
            {submitting ? 'Đang hủy...' : 'Xác nhận hủy'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
