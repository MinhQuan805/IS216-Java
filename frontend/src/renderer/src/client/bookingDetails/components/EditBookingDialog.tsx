import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { bookingsApi } from '@renderer/admin/features/bookings/data/api'
import {
  type Booking,
  createBookingSchema,
  type CreateBookingRequest
} from '@renderer/admin/features/bookings/data/schema'

type EditBookingDialogProps = {
  bookingId: number
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export default function EditBookingDialog({
  bookingId,
  open,
  onOpenChange,
  onSuccess
}: EditBookingDialogProps) {
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [booking, setBooking] = useState<Booking | null>(null)

  const form = useForm<CreateBookingRequest>({
    resolver: zodResolver(createBookingSchema),
    defaultValues: {
      customerId: 0,
      roomId: 0,
      checkInDate: '',
      checkOutDate: '',
      specialRequests: ''
    }
  })

  useEffect(() => {
    if (!open || !bookingId) return

    const fetchBooking = async () => {
      try {
        setLoading(true)
        const data = await bookingsApi.getById(bookingId)
        if (!data) {
          toast.error('Không tìm thấy thông tin đặt phòng!')
          onOpenChange(false)
          return
        }
        setBooking(data)
        form.reset({
          customerId: data.customerId || 0,
          roomId: data.roomId || 0,
          checkInDate: data.checkInDate ? data.checkInDate.split('T')[0] : '',
          checkOutDate: data.checkOutDate ? data.checkOutDate.split('T')[0] : '',
          specialRequests: data.specialRequests || ''
        })
      } catch (err) {
        console.error('Failed to fetch booking:', err)
        toast.error('Lỗi khi tải thông tin đặt phòng!')
        onOpenChange(false)
      } finally {
        setLoading(false)
      }
    }

    fetchBooking()
  }, [open, bookingId, form, onOpenChange])

  const onSubmit = async (values: CreateBookingRequest) => {
    if (!booking) return
    try {
      setSubmitting(true)
      await bookingsApi.update(booking.id, values)
      toast.success('Cập nhật thông tin đặt phòng thành công!')
      onOpenChange(false)
      onSuccess()
    } catch (err) {
      console.error('Failed to update booking:', err)
      toast.error('Cập nhật thất bại. Hãy thử lại sau!')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader className="text-start">
          <DialogTitle className="text-2xl font-bold text-main">Sửa thông tin đặt phòng</DialogTitle>
          <DialogDescription>
            Cập nhật thời gian lưu trú và yêu cầu đặc biệt tại đây. Nhấn lưu khi hoàn tất.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="py-1 pe-3">
            <Form {...form}>
              <form
                id="booking-edit-form"
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-4 px-0.5"
              >
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="checkInDate"
                    render={({ field }) => (
                      <FormItem className="flex flex-col gap-1 space-y-0">
                        <FormLabel>Ngày nhận phòng</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="checkOutDate"
                    render={({ field }) => (
                      <FormItem className="flex flex-col gap-1 space-y-0">
                        <FormLabel>Ngày trả phòng</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="specialRequests"
                  render={({ field }) => (
                    <FormItem className="flex flex-col gap-1 space-y-0">
                      <FormLabel>Yêu cầu đặc biệt</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="VD: Phòng yên tĩnh, tầng cao, thêm giường phụ..."
                          className="min-h-[100px]"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </form>
            </Form>
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
            Hủy
          </Button>
          <Button type="submit" form="booking-edit-form" disabled={submitting || loading}>
            {submitting ? 'Đang lưu...' : 'Lưu'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
