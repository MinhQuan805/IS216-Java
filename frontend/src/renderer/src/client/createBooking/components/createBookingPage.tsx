import { zodResolver } from '@hookform/resolvers/zod'
import { bookingsApi } from '@renderer/admin/features/bookings/data/api'
import { Booking } from '@renderer/admin/features/bookings/data/schema'
import { customersApi } from '@renderer/admin/features/customers/data/api'
import { Customer } from '@renderer/admin/features/customers/data/schema'
import { pdfApi } from '@renderer/admin/features/pdf/api'
import { policiesApi } from '@renderer/admin/features/policies/data/api'
import { Policy } from '@renderer/admin/features/policies/data/schema'
import { PoliciesDialog } from '@renderer/client/createBooking/components/PoliciesDialog'
import { createBookingSchema, CreateBooking } from '@renderer/client/createBooking/data/schema'
import { promotionsApi } from '@renderer/admin/features/pricing/data/api'
import { RoomDetail } from '@renderer/client/search/data/roomDetailSchema'
import {
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input
} from '@renderer/components/ui'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@renderer/components/ui/alert-dialog'
import { Textarea } from '@renderer/components/ui/textarea'
import { format } from 'date-fns'
import { Calendar, CreditCard, Globe, Mail, MapPin, Phone, User, Tag } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

type CreateBookingPageProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  setBookings: (bookings: Booking[]) => void
  rooms: RoomDetail[]
  checkInDate: Date
  checkOutDate: Date
}

export default function CreateBookingPage({
  open,
  onOpenChange,
  setBookings,
  rooms,
  checkInDate,
  checkOutDate
}: CreateBookingPageProps) {
  const totalPrice = rooms.reduce((sum, room) => sum + room.rawPrice, 0)

  const form = useForm<CreateBooking>({
    resolver: zodResolver(createBookingSchema),
    defaultValues: {
      customer: {
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        idNumber: '',
        nationality: '',
        dateOfBirth: '',
        address: '',
        notes: '',
        isVIP: false
      },
      specialRequests: '',
      isAcceptPolicies: false
    }
  })

  const [policies, setPolicies] = useState<Policy[] | null>(null)
  const [openConfirmBox, setOpenConfirmBox] = useState<boolean>(false)
  const [customer, setCustomer] = useState<Customer | undefined>(undefined)

  // Promotion states
  const [promoCodeInput, setPromoCodeInput] = useState('')
  const [appliedPromo, setAppliedPromo] = useState<any | null>(null)
  const [discountAmount, setDiscountAmount] = useState(0)

  // Lấy policies
  useEffect(() => {
    async function fetchPolicies() {
      try {
        const data = await policiesApi.list()
        setPolicies(data)
      } catch (err) {
        console.log('Failed to fetch policies: ', err)
        toast.error('Lỗi! Hãy thử lại sau.')
      }
    }
    fetchPolicies()
  }, [])

  const handleApplyPromo = async () => {
    const code = promoCodeInput.trim().toUpperCase()
    if (!code) return

    try {
      toast.info('Đang kiểm tra mã khuyến mãi...')
      const activePromotions = await promotionsApi.listActive()
      const promo = activePromotions.find((p) => p.code.toUpperCase() === code)

      if (!promo) {
        toast.error('Mã khuyến mãi không tồn tại, hết lượt dùng hoặc đã hết hạn!')
        return
      }

      setAppliedPromo(promo)

      // Calculate discount
      let discount = 0
      if (promo.discountType === 'PERCENTAGE') {
        discount = totalPrice * (promo.discountValue / 100)
      } else {
        discount = promo.discountValue
      }
      discount = Math.min(discount, totalPrice)
      setDiscountAmount(discount)

      toast.success('Áp dụng mã khuyến mãi thành công!')
    } catch (err) {
      console.error(err)
      toast.error('Lỗi khi kiểm tra mã khuyến mãi!')
    }
  }

  const handleRemovePromo = () => {
    setAppliedPromo(null)
    setPromoCodeInput('')
    setDiscountAmount(0)
    toast.success('Đã gỡ bỏ mã khuyến mãi.')
  }

  async function handleConfirmInfo(data: CreateBooking) {
    try {
      toast.info('Đang kiểm tra thông tin ...')
      const isExists = await customersApi.exists(data.customer.email)

      if (!isExists) handleCreateCustomer()
      else setOpenConfirmBox(isExists)
    } catch (err) {
      toast.error('Lỗi! Hãy thử lại sau.')
      console.log(err)
    }
  }

  async function handleGetExistingCustomer() {
    try {
      toast.info('Đang tìm thông tin khách hàng ...')
      const customer = await customersApi.getByEmail(form.getValues().customer.email)
      setCustomer(customer)
    } catch (err) {
      toast.error('Lỗi! Hãy thử lại sau.')
      console.log(err)
    }
  }

  async function handleCreateCustomer() {
    try {
      toast.info('Đang lưu thông tin khách hàng ...')
      const customer = await customersApi.create(form.getValues().customer)
      setCustomer(customer)
    } catch (err) {
      toast.error('Lưu thông tin thất bại! Hãy thử lại sau.')
      console.log(err)
    }
  }

  // Booking khi xác định đc customers
  useEffect(() => {
    async function handleCreateBooking() {
      try {
        if (!customer || !policies) return

        toast.info('Đang đặt phòng ...')

        const newBookings = await Promise.all(
          rooms.map(async (room) => {
            return await bookingsApi.create({
              customerId: customer.id,
              roomId: room.id,
              checkInDate: format(checkInDate, 'yyyy-MM-dd'),
              checkOutDate: format(checkOutDate, 'yyyy-MM-dd'),
              specialRequests: form.getValues().specialRequests,
              promoCode: appliedPromo ? appliedPromo.code : undefined
            })
          })
        )

        onOpenChange(false)
        setBookings(newBookings)

        for (const b of newBookings) {
          pdfApi.info(b.id)
        }
      } catch (err) {
        toast.error('Đặt phòng thất bại! Hãy thử lại sau.')
        console.log(err)
      }
    }

    handleCreateBooking()
  }, [customer, policies])

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold flex items-center gap-2">
              <User className="w-5 h-5" /> Nhập thông tin của bạn
            </DialogTitle>
          </DialogHeader>

          <Form {...form}>
            <form
              className="space-y-6"
              onSubmit={(e) => {
                e.preventDefault()
                form.handleSubmit(handleConfirmInfo)(e)
              }}
            >
              {/* Hàng 1: Họ và Tên */}
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="customer.firstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Họ <span className="text-red-400">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Nguyễn" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="customer.lastName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Tên <span className="text-red-400">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Văn A" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Hàng 2: Email và SĐT */}
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="customer.email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <Mail className="w-4 h-4" /> Email <span className="text-red-400">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="example@gmail.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="customer.phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <Phone className="w-4 h-4" /> SĐT
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="090..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Hàng 3: CMND và Quốc tịch */}
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="customer.idNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <CreditCard className="w-4 h-4" /> Số CMND/CCCD
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="customer.nationality"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <Globe className="w-4 h-4" /> Quốc tịch
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Việt Nam" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Hàng 4: Ngày sinh và Địa chỉ */}
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="customer.dateOfBirth"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" /> Ngày sinh
                      </FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="customer.address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <MapPin className="w-4 h-4" /> Địa chỉ
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Số nhà, tên đường..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Special Requests */}
              <FormField
                control={form.control}
                name="specialRequests"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Textarea placeholder="Yêu cầu đặc biệt ..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Mã khuyến mãi */}
              <div className="border border-dashed border-slate-200 rounded-lg p-4 bg-slate-50/50 space-y-3">
                <div className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
                  <Tag className="w-4 h-4 text-orange-500" /> Mã khuyến mãi (nếu có)
                </div>
                <div className="flex gap-2">
                  <Input
                    placeholder="VD: SUMMER2026"
                    value={promoCodeInput}
                    onChange={(e) => setPromoCodeInput(e.target.value)}
                    disabled={!!appliedPromo}
                    className="uppercase"
                  />
                  {appliedPromo ? (
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={handleRemovePromo}
                    >
                      Hủy bỏ
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={handleApplyPromo}
                      disabled={!promoCodeInput.trim()}
                    >
                      Áp dụng
                    </Button>
                  )}
                </div>

                {appliedPromo && (
                  <div className="text-sm text-emerald-600 font-medium flex items-center gap-1">
                    ✓ Đã áp dụng mã <span className="font-bold uppercase">{appliedPromo.code}</span>: 
                    Giảm {appliedPromo.discountType === 'PERCENTAGE' ? `${appliedPromo.discountValue}%` : `${appliedPromo.discountValue.toLocaleString()} VND`}
                  </div>
                )}
              </div>

              {/* Bảng tính giá */}
              <div className="bg-slate-50 rounded-lg p-4 space-y-2 border border-slate-100">
                {rooms.map(room => (
                  <div key={room.id} className="flex justify-between text-sm text-slate-500 mb-2">
                    <span>Phòng {room.roomNumber} - {room.roomTypeName}:</span>
                    <span className="font-medium">
                      {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
                        room.rawPrice
                      )}
                    </span>
                  </div>
                ))}

                {appliedPromo && discountAmount > 0 && (
                  <div className="flex justify-between text-sm text-emerald-600">
                    <span>Giảm giá:</span>
                    <span className="font-medium">
                      -{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
                        discountAmount
                      )}
                    </span>
                  </div>
                )}
                <div className="border-t border-slate-200 my-2" />
                <div className="flex justify-between text-base font-bold text-slate-900">
                  <span>Tổng tiền thanh toán:</span>
                  <span className="text-xl text-orange-600 font-black">
                    {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
                      totalPrice - discountAmount
                    )}
                  </span>
                </div>
              </div>

              <FormField
                control={form.control}
                name="isAcceptPolicies"
                render={({ field }) => (
                  <FormItem className="flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <FormControl>
                        <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                      <FormLabel>Tôi đồng ý với các chính sách của khách sạn</FormLabel>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex flex-col gap-2">
                {policies && <PoliciesDialog policies={policies} />}
                <Button type="submit" className="flex-1">
                  ĐẶT PHÒNG NGAY!
                </Button>
              </div>
            </form>
          </Form>

          <DialogFooter className="text-justify">
            Quý khách vui lòng liên hệ với khách sạn qua hotline bên dưới / đến quầy lễ tân để được
            tư vấn giảm giá.
            <div className="mt-5 text-muted-foreground italic text-justify"></div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm box */}
      <AlertDialog open={openConfirmBox} onOpenChange={setOpenConfirmBox}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận thông tin khách hàng</AlertDialogTitle>
            <AlertDialogDescription>
              Chúng tôi nhận thấy rằng những thông tin bạn vừa cung cấp trùng với một khách hàng
              trước đó. Nếu đó không phải là bạn, vui lòng sửa lại thông tin cho phù hợp.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => setOpenConfirmBox(false)}>
              Sửa lại thông tin
            </Button>
            <Button
              onClick={() => {
                setOpenConfirmBox(false)
                handleGetExistingCustomer()
              }}
            >
              Xác nhận thông tin
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
