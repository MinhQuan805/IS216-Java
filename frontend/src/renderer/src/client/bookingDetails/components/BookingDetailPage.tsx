import { toast } from 'sonner'

import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { Search } from 'lucide-react'

import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

import BookingDetailCard from '@renderer/client/bookingDetails/components/BookingDetailCard'
import { bookingDetailApi } from '@renderer/client/bookingDetails/data/bookingDetailApi'
import { useState } from 'react'
import { BookingDetail } from '@renderer/client/bookingDetails/data/schema'
import { paymentApi } from '@renderer/admin/features/payments/data/api'

import EditCustomerDialog from '@renderer/client/bookingDetails/components/EditCustomerDialog'
import EditBookingDialog from '@renderer/client/bookingDetails/components/EditBookingDialog'
import CancelBookingDialog from '@renderer/client/bookingDetails/components/CancelBookingDialog'

const formSchema = z.object({
  customer_email: z.string().min(1, 'Email là bắt buộc').email('Email không hợp lệ'),
  booking_id: z.number().min(1, { message: 'Mã đặt phòng là bắt buộc' }),
  room_id: z.number().min(1, { message: 'Mã phòng là bắt buộc' })
})

type FormValues = z.infer<typeof formSchema>

export default function BookingDetailPage() {
  const [bookingDetails, setBookingDetails] = useState<BookingDetail | null>(null)
  const [loading, setLoading] = useState<boolean>(false)

  const [editCustomerOpen, setEditCustomerOpen] = useState(false)
  const [editBookingOpen, setEditBookingOpen] = useState(false)
  const [cancelBookingOpen, setCancelBookingOpen] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema)
  })

  // New state to keep roomId for refresh
  const [roomIdState, setRoomIdState] = useState<number>(0)

  const onSubmit = async (formVals: FormValues) => {
    try {
      setLoading(true)
      setBookingDetails(null)

      const data = await bookingDetailApi.list({
        id: formVals.booking_id,
        roomId: formVals.room_id,
        email: formVals.customer_email
      })

      if (!data) toast.error('Không tìm thấy đơn đặt phòng nào!')
      else {
        setBookingDetails(data)
        // store roomId for later refresh
        setRoomIdState(formVals.room_id)
      }
    } catch (error) {
      toast.error('Không tìm thấy đơn đặt phòng nào!')
      console.log('Failed to fetch booking details: ', error)
    } finally {
      setLoading(false)
    }
  }

  const handleRefresh = async (customEmail?: string) => {
    if (!bookingDetails) return
    try {
      const data = await bookingDetailApi.list({
        id: bookingDetails.id,
        roomId: roomIdState,
        email: customEmail || bookingDetails.customerEmail
      })
      if (data) {
        setBookingDetails(data)
      }
    } catch (error) {
      console.log('Failed to refresh booking details: ', error)
    }
  }

  async function handlePayment() {
    try {
      if (!bookingDetails) {
        toast.error('Hiện chưa thanh toán được! Hãy thử lại sau ...')
        return
      }

      paymentApi.create({
        bookingId: bookingDetails.id,
        amount: bookingDetails.totalPrice
      })
      toast.success('Thanh toán thành công!')
      window.location.reload()
    } catch (err) {
      console.log('Failed to create payment: ', err)
      toast.error('Lỗi thanh toán! Hãy thử lại sau ...')
    }
  }

  return (
    <div className="mt-10 space-y-10 px-20">
      <div className="flex flex-col items-center justify-center">
        <h2 className="text-5xl mb-8 text-main font-semibold leading-relaxed">Tra cứu đặt phòng</h2>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-2">
          <div className="flex gap-2">
            {/* Booking ID */}
              <div className="flex flex-col gap-1">
                <Label htmlFor="booking_id">Mã đặt phòng</Label>
                <Input
                  id="booking_id"
                  placeholder="1"
                  {...register('booking_id', { valueAsNumber: true })}
                />
                {errors.booking_id && (
                  <span className="text-red-500 text-sm">{errors.booking_id.message}</span>
                )}
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="room_id">Mã phòng</Label>
                <Input
                  id="room_id"
                  placeholder="101"
                  {...register('room_id', { valueAsNumber: true })}
                />
                {errors.room_id && (
                  <span className="text-red-500 text-sm">{errors.room_id.message}</span>
                )}
              </div>

            {/* Email */}
            <div className="flex flex-col gap-1">
              <Label htmlFor="customer_email">Email KH</Label>
              <Input
                id="customer_email"
                placeholder="abc@example.com"
                {...register('customer_email')}
              />
              {errors.customer_email && (
                <span className="text-red-500 text-sm">{errors.customer_email.message}</span>
              )}
            </div>
          </div>

          {/* Button */}
          <Button type="submit" className="flex items-center gap-1">
            Tra cứu <Search className="w-4 h-4" />
          </Button>
        </form>
      </div>
      {loading ? (
        <Card className="w-full">
          <CardHeader>
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
          </CardHeader>
          <CardContent>
            <Skeleton className="aspect-video w-full" />
          </CardContent>
        </Card>
      ) : (
        bookingDetails && (
          <>
            <BookingDetailCard bookingDetail={bookingDetails} />
            {bookingDetails.status === 'PENDING' && (
              <div className="flex flex-col item-center justify-center gap-2">
                <Button variant="outline" onClick={() => setEditCustomerOpen(true)}>
                  Sửa thông tin cá nhân
                </Button>
                <Button variant="outline" onClick={() => setEditBookingOpen(true)}>
                  Sửa thông tin đặt phòng
                </Button>
                <Button variant="destructive" onClick={() => setCancelBookingOpen(true)}>
                  Hủy đặt phòng
                </Button>
                <Button onClick={handlePayment}>Thanh toán ngay</Button>
              </div>
            )}

            <EditCustomerDialog
              customerEmail={bookingDetails.customerEmail}
              open={editCustomerOpen}
              onOpenChange={setEditCustomerOpen}
              onSuccess={(newEmail) => {
                handleRefresh(newEmail)
              }}
            />

            <EditBookingDialog
              bookingId={bookingDetails.id}
              open={editBookingOpen}
              onOpenChange={setEditBookingOpen}
              onSuccess={() => handleRefresh()}
            />

            <CancelBookingDialog
              bookingId={bookingDetails.id}
              open={cancelBookingOpen}
              onOpenChange={setCancelBookingOpen}
              onSuccess={() => handleRefresh()}
            />
          </>
        )
      )}
    </div>
  )
}
