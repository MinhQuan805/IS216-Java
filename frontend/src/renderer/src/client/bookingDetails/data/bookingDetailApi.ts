import { api } from '@renderer/admin/lib/api'
import { BookingDetail } from '@renderer/client/bookingDetails/data/schema'

export const bookingDetailApi = {
  list: (params: { id: number; roomId?: number; email: string }) =>
    api.get<BookingDetail>(
      `/bookings/${params.id}/detail${params.roomId !== undefined ? `?roomId=${params.roomId}&` : '?'}email=${encodeURIComponent(params.email)}`
    )
}
