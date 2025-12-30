"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { BookOpen, Tag, Calendar } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export default function QuanLyMonHocLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()

  const isMonHoc = pathname === "/quan-ly-mon-hoc/mon-hoc"
  const isLoaiMonHoc = pathname === "/quan-ly-mon-hoc/loai-mon-hoc"
  const isMoMonHoc = pathname === "/quan-ly-mon-hoc/mo-mon-hoc"

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Quản lý môn học
              </h1>
              <p className="text-muted-foreground mt-1 text-sm">
                Quản lý môn học, loại môn học và mở môn học
              </p>
            </div>

            <div className="flex bg-muted p-1 rounded-lg">
              <Link href="/quan-ly-mon-hoc/mon-hoc">
                <Button 
                  variant={isMonHoc ? "secondary" : "ghost"}
                  size="sm"
                  className={cn(
                    "rounded-md px-4",
                    isMonHoc && "bg-background shadow-sm text-primary font-semibold"
                  )}
                >
                  <BookOpen className="size-4 mr-2" />
                  Môn học
                </Button>
              </Link>
              <Link href="/quan-ly-mon-hoc/loai-mon-hoc">
                <Button 
                  variant={isLoaiMonHoc ? "secondary" : "ghost"}
                  size="sm"
                  className={cn(
                    "rounded-md px-4",
                    isLoaiMonHoc && "bg-background shadow-sm text-primary font-semibold"
                  )}
                >
                  <Tag className="size-4 mr-2" />
                  Loại môn học
                </Button>
              </Link>
              <Link href="/quan-ly-mon-hoc/mo-mon-hoc">
                <Button 
                  variant={isMoMonHoc ? "secondary" : "ghost"}
                  size="sm"
                  className={cn(
                    "rounded-md px-4",
                    isMoMonHoc && "bg-background shadow-sm text-primary font-semibold"
                  )}
                >
                  <Calendar className="size-4 mr-2" />
                  Mở môn học
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
      <div className="flex-1">
        {children}
      </div>
    </div>
  )
}

