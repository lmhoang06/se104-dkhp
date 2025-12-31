"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { 
  Users,
  Loader2, 
  Tag,
  MapPin,
} from "lucide-react"

import {
  setRouter,
  getClientAuthService,
} from "@/lib/auth/client"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import QuanLyThongTinSinhVien from "./components/QuanLyThongTinSinhVien"
import QuanLyLoaiDoiTuong from "./components/QuanLyLoaiDoiTuong"
import QuanLyDanhSachDiaPhuong from "./components/QuanLyDanhSachDiaPhuong"

type ViewType = "thong-tin-sinh-vien" | "loai-doi-tuong" | "dia-phuong"

export default function QuanLySinhVienPage() {
  const router = useRouter()

  // Auth state
  const [isAuthChecking, setIsAuthChecking] = React.useState(true)
  const [isAuthenticated, setIsAuthenticated] = React.useState(false)

  // View state
  const [activeView, setActiveView] = React.useState<ViewType>("thong-tin-sinh-vien")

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
              Quản lý sinh viên
            </h1>
            <p className="text-muted-foreground mt-1">
              Quản lý hồ sơ sinh viên, loại đối tượng và danh sách địa phương
            </p>
          </div>

          <div className="flex bg-muted p-1 rounded-lg self-start">
            <Button 
              variant={activeView === "thong-tin-sinh-vien" ? "secondary" : "ghost"}
              size="sm"
              className={cn(
                "rounded-md px-4",
                activeView === "thong-tin-sinh-vien" && "bg-background shadow-sm text-primary font-semibold"
              )}
              onClick={() => {
                setActiveView("thong-tin-sinh-vien")
              }}
            >
              <Users className="size-4 mr-2" />
              Quản lý hồ sơ sinh viên
            </Button>
            <Button 
              variant={activeView === "loai-doi-tuong" ? "secondary" : "ghost"}
              size="sm"
              className={cn(
                "rounded-md px-4",
                activeView === "loai-doi-tuong" && "bg-background shadow-sm text-primary font-semibold"
              )}
              onClick={() => {
                setActiveView("loai-doi-tuong")
              }}
            >
              <Tag className="size-4 mr-2" />
              Quản lý loại đối tượng
            </Button>
            <Button 
              variant={activeView === "dia-phuong" ? "secondary" : "ghost"}
              size="sm"
              className={cn(
                "rounded-md px-4",
                activeView === "dia-phuong" && "bg-background shadow-sm text-primary font-semibold"
              )}
              onClick={() => {
                setActiveView("dia-phuong")
              }}
            >
              <MapPin className="size-4 mr-2" />
              Quản lý danh sách địa phương
            </Button>
          </div>
        </div>

        {activeView === "thong-tin-sinh-vien" ? (
          <QuanLyThongTinSinhVien />
        ) : activeView === "loai-doi-tuong" ? (
          <QuanLyLoaiDoiTuong />
        ) : activeView === "dia-phuong" ? (
          <QuanLyDanhSachDiaPhuong />
        ) : null}
      </div>
    </div>
  )
}
