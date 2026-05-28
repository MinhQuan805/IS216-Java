import { Ban, Search } from 'lucide-react'
import CreateBookingPage from '@renderer/client/createBooking/components/createBookingPage'
import CompleteDialog from '@renderer/client/createBooking/components/CompletePage'
import { Booking } from '@renderer/admin/features/bookings/data/schema'
import { addDays, format } from 'date-fns'

import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { useState, useRef } from 'react'
import { roomsApi } from '@renderer/admin/features/rooms/data/api'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  Input,
  Label,
  Skeleton
} from '@renderer/components/ui'
import { toast } from 'sonner'
import { RoomDetail } from '@renderer/client/search/data/roomDetailSchema'
import RoomCard from '@renderer/client/search/components/RoomCard'
import { roomDetailApi } from '@renderer/client/search/data/roomDetailApi'
import CheckInOutPicker from '@renderer/components/checkinout-picker'

const formSchema = z.object({
  checkInDate: z.date(),
  checkOutDate: z.date(),
  capacity: z.number('Dữ liệu không hợp lệ').min(1, 'Dữ liệu không hợp lệ')
})

type FormValues = z.infer<typeof formSchema>

export default function BookingDetailPage() {
  const [rooms, setRooms] = useState<RoomDetail[] | null>(null)
  const [loading, setLoading] = useState<boolean>(false)

  const [selectedRooms, setSelectedRooms] = useState<RoomDetail[]>([])
  const [isBookingOpen, setIsBookingOpen] = useState(false)
  const [bookings, setBookings] = useState<Booking[] | undefined>(undefined)
  const bookingSuccessRef = useRef(false)

  const handleToggleRoom = (room: RoomDetail) => {
    setSelectedRooms(prev => {
      const exists = prev.some(r => r.id === room.id)
      if (exists) return prev.filter(r => r.id !== room.id)
      return [...prev, room]
    })
  }

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      checkInDate: new Date(),
      checkOutDate: addDays(new Date(), 1),
      capacity: 4
    }
  })

  const onSubmit = async (formVals: FormValues) => {
    try {
      setLoading(true)
      setRooms(null)
      setSelectedRooms([])

      const data = await roomDetailApi.list({
        checkInDate: format(formVals.checkInDate, 'yyyy-MM-dd'),
        checkOutDate: format(formVals.checkOutDate, 'yyyy-MM-dd'),
        capacity: formVals.capacity
      })

      if (!data) toast.error('Không tìm thấy phòng phù hợp!')
      else setRooms(data)
    } catch (error) {
      toast.error('Không tìm thấy phòng phù hợp!')
      console.log('Failed to fetch rooms: ', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mt-10 space-y-10 px-20">
      <div className="flex flex-col items-center justify-center">
        <h2 className="text-5xl mb-8 text-main font-semibold leading-relaxed">Đặt phòng</h2>

        {/* Form */}
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex gap-1 items-end">
          <CheckInOutPicker
            defaultValue={{
              checkIn: form.getValues().checkInDate,
              checkOut: form.getValues().checkOutDate
            }}
            onChange={(v) => {
              ;(form.setValue('checkInDate', v.checkIn ?? new Date()),
                form.setValue('checkOutDate', v.checkOut ?? new Date()))
            }}
          />

          <div className="flex flex-col gap-1">
            <Label htmlFor="capacity">Số người ở</Label>
            <Input
              id="capacity"
              {...form.register('capacity', {
                valueAsNumber: true
              })}
            ></Input>
          </div>

          <div className="flex gap-2">
            <Button type="submit" className="flex items-center gap-1">
              Tìm phòng <Search className="w-4 h-4" />
            </Button>
            {selectedRooms.length > 0 && (
              <Button 
                type="button" 
                className="flex items-center gap-1 bg-orange-600 hover:bg-orange-700 text-white" 
                onClick={async () => {
                  try {
                    toast.info('Đang giữ phòng...')
                    await Promise.all(
                      selectedRooms.map((r) => roomsApi.updateStatus(r.id, 'RESERVED' as any))
                    )
                    bookingSuccessRef.current = false
                    setIsBookingOpen(true)
                  } catch (err) {
                    toast.error('Lỗi khi giữ phòng, vui lòng thử lại sau.')
                    console.error(err)
                  }
                }}
              >
                Đặt phòng ngay! ({selectedRooms.length})
              </Button>
            )}
          </div>
        </form>
        <div>
          {form.formState.errors.capacity && (
            <span className="text-red-500 text-sm">{form.formState.errors.capacity.message}</span>
          )}
        </div>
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
        <>
          {rooms && (
            <>
              {rooms.length ? (
                <RoomCard
                  rooms={rooms}
                  checkInDate={form.getValues().checkInDate}
                  checkOutDate={form.getValues().checkOutDate}
                  selectedRooms={selectedRooms}
                  onToggleRoom={handleToggleRoom}
                />
              ) : (
                <div className="size-full flex flex-col items-center justify-center gap-2">
                  <Ban className="size-20 text-muted-foreground" />
                  <p className="text-xl text-muted-foreground w-1/2 text-center">
                    Hiện không có loại phòng này, hãy thử lại sau...
                  </p>
                </div>
              )}
            </>
          )}
        </>
      )}

      {isBookingOpen && (
        <CreateBookingPage
          open={isBookingOpen}
          onOpenChange={async (open) => {
            setIsBookingOpen(open)
            if (!open && !bookingSuccessRef.current) {
              try {
                await Promise.all(
                  selectedRooms.map((r) => roomsApi.updateStatus(r.id, 'AVAILABLE' as any))
                )
              } catch (err) {
                console.error('Lỗi khi hoàn tác giữ phòng:', err)
              }
            }
          }}
          setBookings={(newBookings) => {
            bookingSuccessRef.current = true
            setBookings(newBookings)
          }}
          rooms={selectedRooms}
          checkInDate={form.getValues().checkInDate}
          checkOutDate={form.getValues().checkOutDate}
        />
      )}

      {bookings && bookings.length > 0 && (
        <CompleteDialog bookingIds={bookings.map(b => b.id)} open={true} />
      )}
    </div>
  )
}
