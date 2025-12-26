"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { 
  Search, 
  BookOpen,
  Loader2, 
  AlertCircle,
  Edit,
  Trash2,
  X,
  Save,
  GraduationCap,
  ArrowLeft,
  Plus,
} from "lucide-react"

import {
  setRouter,
  getClientAuthService,
  getAuthenticatedFetch,
} from "@/lib/auth/client"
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
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

// Types
type Nganh = {
  maNganh: string
  tenNganh: string
  khoa: {
    maKhoa: string
    tenKhoa: string
  } | null
}

type MonHoc = {
  maMonHoc: string
  tenMonHoc: string
  soTiet: number
  loaiMonHoc: {
    maLoaiMonHoc: string
    tenLoaiMonHoc: string
  } | null
}

type ChuongTrinhHocItem = {
  maNganh: string
  maMonHoc: string
  hocKy: number
  monHoc: MonHoc | null
}

type GroupedByHocKy = {
  hocKy: number
  monHoc: ChuongTrinhHocItem[]
}

type ViewType = "danh-sach" | "chi-tiet" | "chinh-sua"

export default function QuanLyChuongTrinhHocPage() {
  const router = useRouter()

  // Auth state
  const [isAuthChecking, setIsAuthChecking] = React.useState(true)
  const [isAuthenticated, setIsAuthenticated] = React.useState(false)

  // View state
  const [activeView, setActiveView] = React.useState<ViewType>("danh-sach")
  const [selectedNganh, setSelectedNganh] = React.useState<Nganh | null>(null)

  // List data state
  const [nganhList, setNganhList] = React.useState<Nganh[]>([])
  const [isLoadingNganh, setIsLoadingNganh] = React.useState(true)
  const [errorNganh, setErrorNganh] = React.useState<string | null>(null)

  // Curriculum data state
  const [curriculumData, setCurriculumData] = React.useState<GroupedByHocKy[]>([])
  const [isLoadingCurriculum, setIsLoadingCurriculum] = React.useState(false)
  const [errorCurriculum, setErrorCurriculum] = React.useState<string | null>(null)

  // Available courses for adding
  const [availableMonHoc, setAvailableMonHoc] = React.useState<MonHoc[]>([])
  const [isLoadingMonHoc, setIsLoadingMonHoc] = React.useState(false)

  // Filter state
  const [searchQuery, setSearchQuery] = React.useState("")

  // Add course form state
  const [addCourseForm, setAddCourseForm] = React.useState({
    maMonHoc: "",
    hocKy: "" as number | "",
  })
  const [isAddingCourse, setIsAddingCourse] = React.useState(false)

  // Initialize router and check auth
  React.useEffect(() => {
    setRouter(router)
    const checkAuth = async () => {
      try {
        const authService = getClientAuthService()
        const result = await authService.ensureAuthenticated()
        if (result.ok) {
          setIsAuthenticated(true)
        }
      } catch {
        // Handled by auth service
      } finally {
        setIsAuthChecking(false)
      }
    }
    checkAuth()
  }, [router])

  // Fetch Nganh list
  const fetchNganhList = React.useCallback(async () => {
    setIsLoadingNganh(true)
    setErrorNganh(null)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/danh-sach-nganh")

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        setErrorNganh(data?.message ?? "Không thể tải danh sách ngành")
        return
      }

      const data = await response.json()
      setNganhList(data.data ?? [])
    } catch {
      setErrorNganh("Không thể kết nối máy chủ")
    } finally {
      setIsLoadingNganh(false)
    }
  }, [])

  // Fetch curriculum for selected Nganh
  const fetchCurriculum = React.useCallback(async (maNganh: string) => {
    setIsLoadingCurriculum(true)
    setErrorCurriculum(null)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch(`/api/chuong-trinh-hoc?maNganh=${encodeURIComponent(maNganh)}`)

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        setErrorCurriculum(data?.message ?? "Không thể tải chương trình học")
        return
      }

      const data = await response.json()
      setCurriculumData(data.data ?? [])
    } catch {
      setErrorCurriculum("Không thể kết nối máy chủ")
    } finally {
      setIsLoadingCurriculum(false)
    }
  }, [])

  // Fetch available MonHoc for adding
  const fetchAvailableMonHoc = React.useCallback(async () => {
    setIsLoadingMonHoc(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/mon-hoc")

      if (response.ok) {
        const data = await response.json()
        // Filter out courses already in curriculum
        const existingMaMonHoc = new Set(
          curriculumData.flatMap(group => group.monHoc.map(item => item.maMonHoc))
        )
        const available = (data.data ?? []).filter((m: MonHoc) => !existingMaMonHoc.has(m.maMonHoc))
        setAvailableMonHoc(available)
      }
    } catch {
      // Silently fail
    } finally {
      setIsLoadingMonHoc(false)
    }
  }, [curriculumData])

  React.useEffect(() => {
    if (isAuthenticated) {
      fetchNganhList()
    }
  }, [isAuthenticated, fetchNganhList])

  React.useEffect(() => {
    if (isAuthenticated && selectedNganh && (activeView === "chi-tiet" || activeView === "chinh-sua")) {
      fetchCurriculum(selectedNganh.maNganh)
    }
  }, [isAuthenticated, selectedNganh, activeView, fetchCurriculum])

  React.useEffect(() => {
    if (isAuthenticated && activeView === "chinh-sua" && selectedNganh) {
      fetchAvailableMonHoc()
    }
  }, [isAuthenticated, activeView, selectedNganh, fetchAvailableMonHoc])

  // Handle select Nganh
  const handleSelectNganh = (nganh: Nganh) => {
    setSelectedNganh(nganh)
    setActiveView("chi-tiet")
    setSearchQuery("")
  }

  // Handle remove course
  const handleRemoveCourse = async (maMonHoc: string) => {
    if (!selectedNganh) return

    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch(
        `/api/chuong-trinh-hoc?maNganh=${encodeURIComponent(selectedNganh.maNganh)}&maMonHoc=${encodeURIComponent(maMonHoc)}`,
        { method: "DELETE" }
      )

      const data = await response.json().catch(() => null)
      if (!response.ok) {
        toast.error(data?.message ?? "Xóa môn học thất bại")
        return
      }

      toast.success("Xóa môn học thành công!")
      // Refresh curriculum
      await fetchCurriculum(selectedNganh.maNganh)
      // Refresh available courses
      await fetchAvailableMonHoc()
    } catch {
      toast.error("Lỗi khi xóa môn học")
    }
  }

  // Handle add course
  const handleAddCourse = async () => {
    if (!selectedNganh) return

    if (!addCourseForm.maMonHoc || addCourseForm.hocKy === "") {
      toast.error("Vui lòng chọn môn học và nhập học kỳ")
      return
    }

    if (typeof addCourseForm.hocKy !== "number" || addCourseForm.hocKy <= 0) {
      toast.error("Học kỳ phải là số dương")
      return
    }

    setIsAddingCourse(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/chuong-trinh-hoc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          maNganh: selectedNganh.maNganh,
          maMonHoc: addCourseForm.maMonHoc,
          hocKy: addCourseForm.hocKy,
        }),
      })

      const data = await response.json().catch(() => null)
      if (!response.ok) {
        toast.error(data?.message ?? "Thêm môn học thất bại")
        return
      }

      toast.success("Thêm môn học thành công!")
      // Reset form
      setAddCourseForm({ maMonHoc: "", hocKy: "" })
      // Refresh curriculum
      await fetchCurriculum(selectedNganh.maNganh)
      // Refresh available courses
      await fetchAvailableMonHoc()
    } catch {
      toast.error("Lỗi khi thêm môn học")
    } finally {
      setIsAddingCourse(false)
    }
  }

  // Filter Nganh list
  const filteredNganhList = React.useMemo(() => {
    if (!searchQuery) return nganhList
    const query = searchQuery.toLowerCase()
    return nganhList.filter(n => 
      n.maNganh.toLowerCase().includes(query) ||
      n.tenNganh.toLowerCase().includes(query) ||
      n.khoa?.tenKhoa.toLowerCase().includes(query)
    )
  }, [nganhList, searchQuery])

  if (isAuthChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!isAuthenticated) return null

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Quản lý chương trình học
            </h1>
            <p className="text-muted-foreground mt-1">
              Xem và chỉnh sửa chương trình học theo ngành
            </p>
          </div>

          {activeView !== "danh-sach" && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setActiveView("danh-sach")
                setSelectedNganh(null)
                setSearchQuery("")
              }}
            >
              <ArrowLeft className="size-4 mr-2" />
              Quay lại danh sách
            </Button>
          )}
        </div>

        {activeView === "danh-sach" ? (
          /* View 1: Nganh List */
          <Card className="shadow-sm border-primary/10 overflow-hidden">
            <CardHeader className="pb-3 border-b border-border bg-accent/5">
              <div className="flex flex-col gap-4">
                <div>
                  <CardTitle className="text-xl flex items-center gap-2">
                    <GraduationCap className="size-5 text-primary" />
                    Danh sách ngành
                  </CardTitle>
                  <CardDescription>
                    Tổng cộng {filteredNganhList.length} ngành
                  </CardDescription>
                </div>
                
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    placeholder="Tìm kiếm theo mã ngành, tên ngành hoặc khoa..."
                    className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {isLoadingNganh ? (
                <div className="py-20 flex justify-center">
                  <Loader2 className="size-8 animate-spin text-primary/60" />
                </div>
              ) : errorNganh ? (
                <div className="py-20 text-center space-y-3">
                  <AlertCircle className="size-10 text-destructive mx-auto" />
                  <p className="text-destructive font-medium">{errorNganh}</p>
                  <Button variant="outline" size="sm" onClick={fetchNganhList}>
                    Thử lại
                  </Button>
                </div>
              ) : filteredNganhList.length === 0 ? (
                <div className="py-20 text-center">
                  <p className="text-muted-foreground italic">
                    {searchQuery ? "Không tìm thấy ngành nào phù hợp" : "Chưa có ngành nào trong hệ thống"}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-muted-foreground uppercase bg-accent/10 border-b border-border">
                      <tr>
                        <th className="px-6 py-4 font-bold">Mã ngành</th>
                        <th className="px-6 py-4 font-bold">Tên ngành</th>
                        <th className="px-6 py-4 font-bold">Khoa</th>
                        <th className="px-6 py-4 font-bold text-center">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredNganhList.map((nganh) => (
                        <tr key={nganh.maNganh} className="bg-card hover:bg-accent/20 transition-colors group">
                          <td className="px-6 py-4 font-mono font-bold text-primary">{nganh.maNganh}</td>
                          <td className="px-6 py-4 font-medium text-foreground">{nganh.tenNganh}</td>
                          <td className="px-6 py-4 text-muted-foreground group-hover:text-foreground">
                            {nganh.khoa?.tenKhoa ?? "—"}
                          </td>
                          <td className="px-6 py-4 text-center">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleSelectNganh(nganh)}
                              className="hover:bg-primary/10 hover:text-primary"
                            >
                              <BookOpen className="size-4 mr-1" />
                              Xem chi tiết
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        ) : activeView === "chi-tiet" ? (
          /* View 2: Curriculum Detail */
          selectedNganh && (
            <div className="space-y-6">
              <Card className="shadow-sm border-primary/10">
                <CardHeader className="pb-3 border-b border-border bg-accent/5">
                  <CardTitle className="text-xl flex items-center gap-2">
                    <BookOpen className="size-5 text-primary" />
                    Chương trình học: {selectedNganh.tenNganh}
                  </CardTitle>
                  <CardDescription>
                    Mã ngành: {selectedNganh.maNganh} | Khoa: {selectedNganh.khoa?.tenKhoa ?? "—"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-6">
                  <div className="flex justify-end mb-4">
                    <Button
                      onClick={() => setActiveView("chinh-sua")}
                      className="hover:bg-primary/10 hover:text-primary"
                    >
                      <Edit className="size-4 mr-2" />
                      Chỉnh sửa
                    </Button>
                  </div>

                  {isLoadingCurriculum ? (
                    <div className="py-20 flex justify-center">
                      <Loader2 className="size-8 animate-spin text-primary/60" />
                    </div>
                  ) : errorCurriculum ? (
                    <div className="py-20 text-center space-y-3">
                      <AlertCircle className="size-10 text-destructive mx-auto" />
                      <p className="text-destructive font-medium">{errorCurriculum}</p>
                      <Button variant="outline" size="sm" onClick={() => fetchCurriculum(selectedNganh.maNganh)}>
                        Thử lại
                      </Button>
                    </div>
                  ) : curriculumData.length === 0 ? (
                    <div className="py-20 text-center">
                      <p className="text-muted-foreground italic">
                        Chưa có môn học nào trong chương trình học
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {curriculumData.map((group) => (
                        <Card key={group.hocKy} className="border-primary/20">
                          <CardHeader className="pb-3 border-b border-border bg-accent/5">
                            <CardTitle className="text-lg">
                              Học kỳ {group.hocKy}
                            </CardTitle>
                            <CardDescription>
                              {group.monHoc.length} môn học
                            </CardDescription>
                          </CardHeader>
                          <CardContent className="pt-4">
                            <div className="space-y-3">
                              {group.monHoc.map((item) => (
                                <div
                                  key={`${item.maNganh}-${item.maMonHoc}`}
                                  className="flex items-center justify-between p-3 rounded-lg border border-border bg-card hover:bg-accent/20 transition-colors"
                                >
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2">
                                      <span className="font-mono font-bold text-primary">{item.monHoc?.maMonHoc ?? item.maMonHoc}</span>
                                      <span className="font-medium text-foreground">{item.monHoc?.tenMonHoc ?? "—"}</span>
                                    </div>
                                    <div className="flex items-center gap-2 mt-1">
                                      <Badge variant="secondary" className="text-xs">
                                        {item.monHoc?.soTiet ?? 0} tiết
                                      </Badge>
                                      {item.monHoc?.loaiMonHoc && (
                                        <span className="text-xs text-muted-foreground">
                                          {item.monHoc.loaiMonHoc.tenLoaiMonHoc}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )
        ) : (
          /* View 3: Edit Curriculum */
          selectedNganh && (
            <div className="space-y-6">
              <Card className="shadow-sm border-primary/10">
                <CardHeader className="pb-3 border-b border-border bg-accent/5">
                  <CardTitle className="text-xl flex items-center gap-2">
                    <Edit className="size-5 text-primary" />
                    Chỉnh sửa chương trình học: {selectedNganh.tenNganh}
                  </CardTitle>
                  <CardDescription>
                    Mã ngành: {selectedNganh.maNganh} | Khoa: {selectedNganh.khoa?.tenKhoa ?? "—"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-6">
                  {/* Add Course Form */}
                  <Card className="mb-6 border-primary/20">
                    <CardHeader className="pb-3 border-b border-border bg-accent/5">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Plus className="size-4 text-primary" />
                        Thêm môn học
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="md:col-span-2 space-y-2">
                          <Label htmlFor="maMonHoc">Môn học <span className="text-destructive">*</span></Label>
                          {isLoadingMonHoc ? (
                            <div className="flex items-center gap-2">
                              <Loader2 className="size-4 animate-spin text-primary/60" />
                              <span className="text-sm text-muted-foreground">Đang tải danh sách môn học...</span>
                            </div>
                          ) : (
                            <select
                              id="maMonHoc"
                              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                              value={addCourseForm.maMonHoc}
                              onChange={(e) => setAddCourseForm(prev => ({ ...prev, maMonHoc: e.target.value }))}
                            >
                              <option value="">-- Chọn môn học --</option>
                              {availableMonHoc.map((m) => (
                                <option key={m.maMonHoc} value={m.maMonHoc}>
                                  {m.maMonHoc} - {m.tenMonHoc}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="hocKy">Học kỳ <span className="text-destructive">*</span></Label>
                          <Input
                            id="hocKy"
                            type="number"
                            min="1"
                            value={addCourseForm.hocKy}
                            onChange={(e) => setAddCourseForm(prev => ({ ...prev, hocKy: e.target.value ? parseInt(e.target.value) : "" }))}
                            className="border-primary/30"
                            placeholder="VD: 1"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end mt-4">
                        <Button
                          onClick={handleAddCourse}
                          disabled={isAddingCourse || !addCourseForm.maMonHoc || addCourseForm.hocKy === ""}
                        >
                          {isAddingCourse ? (
                            <>
                              <Loader2 className="size-4 mr-1 animate-spin" />
                              Đang thêm...
                            </>
                          ) : (
                            <>
                              <Plus className="size-4 mr-1" />
                              Thêm môn học
                            </>
                          )}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Curriculum Groups */}
                  {isLoadingCurriculum ? (
                    <div className="py-20 flex justify-center">
                      <Loader2 className="size-8 animate-spin text-primary/60" />
                    </div>
                  ) : errorCurriculum ? (
                    <div className="py-20 text-center space-y-3">
                      <AlertCircle className="size-10 text-destructive mx-auto" />
                      <p className="text-destructive font-medium">{errorCurriculum}</p>
                      <Button variant="outline" size="sm" onClick={() => fetchCurriculum(selectedNganh.maNganh)}>
                        Thử lại
                      </Button>
                    </div>
                  ) : curriculumData.length === 0 ? (
                    <div className="py-20 text-center">
                      <p className="text-muted-foreground italic">
                        Chưa có môn học nào trong chương trình học. Hãy thêm môn học đầu tiên.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {curriculumData.map((group) => (
                        <Card key={group.hocKy} className="border-primary/20">
                          <CardHeader className="pb-3 border-b border-border bg-accent/5">
                            <CardTitle className="text-lg">
                              Học kỳ {group.hocKy}
                            </CardTitle>
                            <CardDescription>
                              {group.monHoc.length} môn học
                            </CardDescription>
                          </CardHeader>
                          <CardContent className="pt-4">
                            <div className="space-y-3">
                              {group.monHoc.map((item) => (
                                <div
                                  key={`${item.maNganh}-${item.maMonHoc}`}
                                  className="flex items-center justify-between p-3 rounded-lg border border-border bg-card hover:bg-accent/20 transition-colors"
                                >
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2">
                                      <span className="font-mono font-bold text-primary">{item.monHoc?.maMonHoc ?? item.maMonHoc}</span>
                                      <span className="font-medium text-foreground">{item.monHoc?.tenMonHoc ?? "—"}</span>
                                    </div>
                                    <div className="flex items-center gap-2 mt-1">
                                      <Badge variant="secondary" className="text-xs">
                                        {item.monHoc?.soTiet ?? 0} tiết
                                      </Badge>
                                      {item.monHoc?.loaiMonHoc && (
                                        <span className="text-xs text-muted-foreground">
                                          {item.monHoc.loaiMonHoc.tenLoaiMonHoc}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleRemoveCourse(item.maMonHoc)}
                                    className="hover:bg-destructive/10 hover:text-destructive"
                                  >
                                    <Trash2 className="size-4 mr-1" />
                                    Xóa
                                  </Button>
                                </div>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )
        )}
      </div>
    </div>
  )
}

