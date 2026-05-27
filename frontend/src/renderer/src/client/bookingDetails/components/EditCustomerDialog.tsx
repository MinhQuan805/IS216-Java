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
import { customersApi } from '@renderer/admin/features/customers/data/api'
import {
  type Customer,
  createCustomerSchema,
  type CreateCustomerRequest
} from '@renderer/admin/features/customers/data/schema'

type EditCustomerDialogProps = {
  customerEmail: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: (newEmail: string) => void
}

export default function EditCustomerDialog({
  customerEmail,
  open,
  onOpenChange,
  onSuccess
}: EditCustomerDialogProps) {
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [customer, setCustomer] = useState<Customer | null>(null)

  const form = useForm<CreateCustomerRequest>({
    resolver: zodResolver(createCustomerSchema),
    defaultValues: {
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
    }
  })

  useEffect(() => {
    if (!open || !customerEmail) return

    const fetchCustomer = async () => {
      try {
        setLoading(true)
        const data = await customersApi.getByEmail(customerEmail)
        if (!data) {
          toast.error('Không tìm thấy thông tin cá nhân!')
          onOpenChange(false)
          return
        }
        setCustomer(data)
        form.reset({
          firstName: data.firstName || '',
          lastName: data.lastName || '',
          email: data.email || '',
          phone: data.phone || '',
          idNumber: data.idNumber || '',
          nationality: data.nationality || '',
          dateOfBirth: data.dateOfBirth ? data.dateOfBirth.split('T')[0] : '',
          address: data.address || '',
          notes: data.notes || '',
          isVIP: !!data.isVIP
        })
      } catch (err) {
        console.error('Failed to fetch customer:', err)
        toast.error('Lỗi khi tải thông tin cá nhân!')
        onOpenChange(false)
      } finally {
        setLoading(false)
      }
    }

    fetchCustomer()
  }, [open, customerEmail, form, onOpenChange])

  const onSubmit = async (values: CreateCustomerRequest) => {
    if (!customer) return
    try {
      setSubmitting(true)
      await customersApi.update(customer.id, values)
      toast.success('Cập nhật thông tin cá nhân thành công!')
      onOpenChange(false)
      onSuccess(values.email)
    } catch (err) {
      console.error('Failed to update customer:', err)
      toast.error('Cập nhật thất bại. Hãy thử lại sau!')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader className="text-start">
          <DialogTitle className="text-2xl font-bold text-main">Sửa thông tin cá nhân</DialogTitle>
          <DialogDescription>
            Cập nhật thông tin chi tiết của quý khách tại đây. Nhấn lưu khi hoàn tất.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="max-h-[60vh] overflow-y-auto py-1 pe-3">
            <Form {...form}>
              <form
                id="customer-edit-form"
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-4 px-0.5"
              >
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="firstName"
                    render={({ field }) => (
                      <FormItem className="flex flex-col gap-1 space-y-0">
                        <FormLabel>Họ</FormLabel>
                        <FormControl>
                          <Input placeholder="Họ" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="lastName"
                    render={({ field }) => (
                      <FormItem className="flex flex-col gap-1 space-y-0">
                        <FormLabel>Tên</FormLabel>
                        <FormControl>
                          <Input placeholder="Tên" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem className="flex flex-col gap-1 space-y-0">
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input placeholder="Email" type="email" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem className="flex flex-col gap-1 space-y-0">
                      <FormLabel>Số điện thoại</FormLabel>
                      <FormControl>
                        <Input placeholder="Số điện thoại" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="idNumber"
                  render={({ field }) => (
                    <FormItem className="flex flex-col gap-1 space-y-0">
                      <FormLabel>CMND/CCCD</FormLabel>
                      <FormControl>
                        <Input placeholder="CMND/CCCD" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="nationality"
                  render={({ field }) => (
                    <FormItem className="flex flex-col gap-1 space-y-0">
                      <FormLabel>Quốc tịch</FormLabel>
                      <FormControl>
                        <Input placeholder="Quốc tịch" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="dateOfBirth"
                  render={({ field }) => (
                    <FormItem className="flex flex-col gap-1 space-y-0">
                      <FormLabel>Ngày sinh</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem className="flex flex-col gap-1 space-y-0">
                      <FormLabel>Địa chỉ</FormLabel>
                      <FormControl>
                        <Input placeholder="Địa chỉ" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem className="flex flex-col gap-1 space-y-0">
                      <FormLabel>Ghi chú</FormLabel>
                      <FormControl>
                        <Input placeholder="Ghi chú" {...field} />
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
          <Button type="submit" form="customer-edit-form" disabled={submitting || loading}>
            {submitting ? 'Đang lưu...' : 'Lưu'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
