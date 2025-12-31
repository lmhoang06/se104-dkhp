"use client"

import * as React from "react"
import { toast } from "sonner"
import { 
  Search, 
  Building2,
  Loader2, 
  AlertCircle,
  Edit,
  ChevronUp,
  ChevronDown,
  X,
  Save,
  Trash2,
  Plus,
} from "lucide-react"

import { getAuthenticatedFetch } from "@/lib/auth/client"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

// Types
type Khoa = {
  maKhoa: string
  tenKhoa: string
}

type SortOrder = "asc" | "desc"
type KhoaSortField = "maKhoa" | "tenKhoa"

type KhoaFormData = {
  maKhoa: string
  tenKhoa: string
}

export default function QuanLyKhoa() {
  // List data state
  const [khoaList, setKhoaList] = React.useState<Khoa[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [editingKhoa, setEditingKhoa] = React.useState<Khoa | null>(null)
  const [formData, setFormData] = React.useState<KhoaFormData>({
    maKhoa: "",
    tenKhoa: "",
  })
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [formErrors, setFormErrors] = React.useState<Record<string, string>>({})
  const [deletingKhoa, setDeletingKhoa] = React.useState<Khoa | null>(null)
  const [isDeleting, setIsDeleting] = React.useState(false)

  // Filter state
  const [filterMaKhoa, setFilterMaKhoa] = React.useState("")
  const [filterTenKhoa, setFilterTenKhoa] = React.useState("")

  // Sort state
  const [sortField, setSortField] = React.useState<KhoaSortField>("maKhoa")
  const [sortOrder, setSortOrder] = React.useState<SortOrder>("asc")

  // Fetch Khoa list
  const fetchKhoaList = React.useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/quan-ly-khoa")

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        setError(data?.message ?? "Không thể tải danh sách khoa")
        return
      }

      const data = await response.json()
      setKhoaList(data.data ?? [])
    } catch {
      setError("Không thể kết nối máy chủ")
    } finally {
      setIsLoading(false)
    }
  }, [])

  React.useEffect(() => {
    fetchKhoaList()
  }, [fetchKhoaList])

  // Handlers
  const handleSort = (field: KhoaSortField) => {
    if (sortField === field) {
      setSortOrder(prev => prev === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortOrder("asc")
    }
  }

  const resetForm = () => {
    setFormData({
      maKhoa: "",
      tenKhoa: "",
    })
    setFormErrors({})
    setEditingKhoa(null)
  }

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {}

    if (!formData.maKhoa.trim()) errors.maKhoa = "Mã khoa là bắt buộc"
    if (!formData.tenKhoa.trim()) errors.tenKhoa = "Tên khoa là bắt buộc"

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleEdit = (khoa: Khoa) => {
    setEditingKhoa(khoa)
    setFormData({
      maKhoa: khoa.maKhoa,
      tenKhoa: khoa.tenKhoa,
    })
    setFormErrors({})
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) return

    setIsSubmitting(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      
      if (editingKhoa) {
        // Update existing Khoa
        const response = await authenticatedFetch(`/api/quan-ly-khoa?maKhoa=${encodeURIComponent(formData.maKhoa)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tenKhoa: formData.tenKhoa,
          }),
        })

        const data = await response.json().catch(() => null)
        if (!response.ok) {
          toast.error(data?.message ?? "Cập nhật khoa thất bại")
          return
        }

        toast.success("Cập nhật khoa thành công!")
      } else {
        // Create new Khoa
        const response = await authenticatedFetch("/api/quan-ly-khoa", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        })

        const data = await response.json().catch(() => null)
        if (!response.ok) {
          toast.error(data?.message ?? "Thêm khoa thất bại")
          return
        }

        toast.success("Thêm khoa thành công!")
      }

      // Refresh list
      resetForm()
      fetchKhoaList()
    } catch {
      toast.error("Lỗi khi lưu thông tin khoa")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (khoa: Khoa) => {
    setIsDeleting(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch(`/api/quan-ly-khoa?maKhoa=${encodeURIComponent(khoa.maKhoa)}`, {
        method: "DELETE",
      })

      const data = await response.json().catch(() => null)
      if (!response.ok) {
        toast.error(data?.message ?? "Xóa khoa thất bại")
        return
      }

      toast.success("Xóa khoa thành công!")
      setDeletingKhoa(null)
      fetchKhoaList()
    } catch {
      toast.error("Lỗi khi xóa khoa")
    } finally {
      setIsDeleting(false)
    }
  }

  const clearFilters = () => {
    setFilterMaKhoa("")
    setFilterTenKhoa("")
  }

  // Filter and sort Khoa list
  const filteredAndSortedList = React.useMemo(() => {
    const filtered = khoaList.filter((k) => {
      if (filterMaKhoa && !k.maKhoa.toLowerCase().includes(filterMaKhoa.toLowerCase())) {
        return false
      }
      if (filterTenKhoa && !k.tenKhoa.toLowerCase().includes(filterTenKhoa.toLowerCase())) {
        return false
      }
      return true
    })

    filtered.sort((a, b) => {
      let comparison = 0
      switch (sortField) {
        case "maKhoa":
          comparison = a.maKhoa.localeCompare(b.maKhoa)
          break
        case "tenKhoa":
          comparison = a.tenKhoa.localeCompare(b.tenKhoa)
          break
      }
      return sortOrder === "asc" ? comparison : -comparison
    })

    return filtered
  }, [khoaList, filterMaKhoa, filterTenKhoa, sortField, sortOrder])

  const hasFilters = filterMaKhoa || filterTenKhoa

  const SortIcon = ({ field }: { field: KhoaSortField }) => {
    if (sortField !== field) return null
    return sortOrder === "asc" ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />
  }

  return (
    <>
      {editingKhoa === null ? (
        /* Khoa List View */
        <Card className="shadow-sm border-primary/10 overflow-hidden">
          <CardHeader className="pb-3 border-b border-border bg-accent/5">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-xl flex items-center gap-2">
                    <Building2 className="size-5 text-primary" />
                    Quản lý khoa
                  </CardTitle>
                  <CardDescription>
                    Tổng cộng {khoaList.length} khoa
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  {hasFilters && (
                    <Button variant="ghost" size="sm" onClick={clearFilters}>
                      <X className="size-4 mr-1" />
                      Xóa bộ lọc
                    </Button>
                  )}
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => {
                      resetForm()
                      setEditingKhoa({ maKhoa: "", tenKhoa: "" })
                    }}
                  >
                    <Plus className="size-4 mr-1" />
                    Thêm mới
                  </Button>
                </div>
              </div>
              
              {/* Filters */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    placeholder="Mã khoa..."
                    className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                    value={filterMaKhoa}
                    onChange={(e) => setFilterMaKhoa(e.target.value)}
                  />
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    placeholder="Tên khoa..."
                    className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                    value={filterTenKhoa}
                    onChange={(e) => setFilterTenKhoa(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="py-20 flex justify-center">
                <Loader2 className="size-8 animate-spin text-primary/60" />
              </div>
            ) : error ? (
              <div className="py-20 text-center space-y-3">
                <AlertCircle className="size-10 text-destructive mx-auto" />
                <p className="text-destructive font-medium">{error}</p>
                <Button variant="outline" size="sm" onClick={fetchKhoaList}>
                  Thử lại
                </Button>
              </div>
            ) : filteredAndSortedList.length === 0 ? (
              <div className="py-20 text-center">
                <p className="text-muted-foreground italic">
                  {hasFilters ? "Không tìm thấy khoa nào phù hợp" : "Chưa có khoa nào trong hệ thống"}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-muted-foreground uppercase bg-accent/10 border-b border-border">
                    <tr>
                      <th 
                        className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                        onClick={() => handleSort("maKhoa")}
                      >
                        <div className="flex items-center gap-1">
                          Mã khoa
                          <SortIcon field="maKhoa" />
                        </div>
                      </th>
                      <th 
                        className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                        onClick={() => handleSort("tenKhoa")}
                      >
                        <div className="flex items-center gap-1">
                          Tên khoa
                          <SortIcon field="tenKhoa" />
                        </div>
                      </th>
                      <th className="px-6 py-4 font-bold text-center">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredAndSortedList.map((khoa) => (
                      <tr key={khoa.maKhoa} className="bg-card hover:bg-accent/20 transition-colors group">
                        <td className="px-6 py-4 font-mono font-bold text-primary">{khoa.maKhoa}</td>
                        <td className="px-6 py-4 font-medium text-foreground">{khoa.tenKhoa}</td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex justify-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(khoa)}
                              className="hover:bg-primary/10 hover:text-primary"
                            >
                              <Edit className="size-4 mr-1" />
                              Sửa
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeletingKhoa(khoa)}
                              className="hover:bg-destructive/10 hover:text-destructive"
                              disabled={isDeleting}
                            >
                              <Trash2 className="size-4 mr-1" />
                              Xóa
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        /* Khoa Add/Edit Form */
        <Card className="shadow-sm border-primary/10 max-w-3xl mx-auto">
          <CardHeader className="pb-3 border-b border-border bg-accent/5">
            <CardTitle className="text-xl flex items-center gap-2">
              {editingKhoa && editingKhoa.maKhoa && editingKhoa.maKhoa !== "" ? <Edit className="size-5 text-primary" /> : <Building2 className="size-5 text-primary" />}
              {editingKhoa && editingKhoa.maKhoa && editingKhoa.maKhoa !== "" ? "Chỉnh sửa khoa" : "Thêm khoa mới"}
            </CardTitle>
            <CardDescription>
              {editingKhoa && editingKhoa.maKhoa && editingKhoa.maKhoa !== ""
                ? `Đang chỉnh sửa khoa: ${editingKhoa.maKhoa} - ${editingKhoa.tenKhoa}`
                : "Điền thông tin để tạo khoa mới"
              }
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="maKhoa">Mã khoa <span className="text-destructive">*</span></Label>
                  <Input
                    id="maKhoa"
                    value={formData.maKhoa}
                    onChange={(e) => setFormData(prev => ({ ...prev, maKhoa: e.target.value }))}
                    disabled={!!(editingKhoa && editingKhoa.maKhoa && editingKhoa.maKhoa !== "")}
                    aria-invalid={Boolean(formErrors.maKhoa)}
                    className="border-primary/30"
                    placeholder="VD: KH001"
                  />
                  {formErrors.maKhoa && (
                    <p className="text-xs text-destructive">{formErrors.maKhoa}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tenKhoa">Tên khoa <span className="text-destructive">*</span></Label>
                  <Input
                    id="tenKhoa"
                    value={formData.tenKhoa}
                    onChange={(e) => setFormData(prev => ({ ...prev, tenKhoa: e.target.value }))}
                    aria-invalid={Boolean(formErrors.tenKhoa)}
                    className="border-primary/30"
                    placeholder="VD: Khoa Công nghệ thông tin"
                  />
                  {formErrors.tenKhoa && (
                    <p className="text-xs text-destructive">{formErrors.tenKhoa}</p>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    resetForm()
                  }}
                  disabled={isSubmitting}
                >
                  <X className="size-4 mr-1" />
                  Hủy
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="size-4 mr-1 animate-spin" />
                      Đang lưu...
                    </>
                  ) : (
                    <>
                      <Save className="size-4 mr-1" />
                      {editingKhoa && editingKhoa.maKhoa && editingKhoa.maKhoa !== "" ? "Cập nhật" : "Thêm khoa"}
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Delete Confirmation Dialog */}
      {deletingKhoa && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="max-w-md w-full mx-4">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2 text-destructive">
                <AlertCircle className="size-5" />
                Xác nhận xóa
              </CardTitle>
              <CardDescription>
                Bạn có chắc chắn muốn xóa khoa &quot;{deletingKhoa.tenKhoa}&quot; (Mã: {deletingKhoa.maKhoa})?
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Hành động này không thể hoàn tác. Nếu khoa đang được sử dụng bởi ngành, bạn sẽ không thể xóa.
              </p>
              <div className="flex justify-end gap-3">
                <Button
                  variant="outline"
                  onClick={() => setDeletingKhoa(null)}
                  disabled={isDeleting}
                >
                  Hủy
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => handleDelete(deletingKhoa)}
                  disabled={isDeleting}
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="size-4 mr-1 animate-spin" />
                      Đang xóa...
                    </>
                  ) : (
                    <>
                      <Trash2 className="size-4 mr-1" />
                      Xóa
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  )
}

