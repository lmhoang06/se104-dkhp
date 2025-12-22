# Client-side Authentication Service

Dịch vụ xác thực phía client tự động xử lý việc kiểm tra phiên đăng nhập, gia hạn token, và đăng xuất khi cần thiết.

## Tổng quan

Service này được thiết kế theo nguyên tắc SOLID với các thành phần:

- **SessionValidator** - Kiểm tra phiên đăng nhập qua `/api/xac-thuc`
- **TokenRenewer** - Gia hạn access token qua `/api/gia-han-phien`
- **LogoutHandler** - Đăng xuất và chuyển hướng đến `/dang-nhap`
- **ClientAuthService** - Điều phối luồng xác thực
- **AuthenticatedFetch** - Wrapper cho fetch tự động xử lý xác thực

## Workflow

```
1. Component/API gọi authenticatedFetch hoặc ensureAuthenticated()
2. Nếu phiên hợp lệ → tiếp tục
3. Nếu phiên không hợp lệ (401) → thử gia hạn token
4. Nếu gia hạn thành công → thử lại request ban đầu
5. Nếu gia hạn thất bại → đăng xuất và chuyển đến /dang-nhap
```

## Cách sử dụng

### 1. Thiết lập Router

Trước khi sử dụng service, bạn cần thiết lập router. Thường làm điều này trong component cha hoặc layout.

```tsx
'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { setRouter } from '@/lib/auth/client';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    setRouter(router);
  }, [router]);

  return <>{children}</>;
}
```

### 2. Sử dụng AuthenticatedFetch cho API calls

Đây là cách khuyến nghị khi gọi các API yêu cầu đăng nhập.

```tsx
'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { setRouter, getAuthenticatedFetch } from '@/lib/auth/client';

export function CourseRegistration() {
  const router = useRouter();
  const [courses, setCourses] = useState([]);

  useEffect(() => {
    setRouter(router);
  }, [router]);

  async function loadCourses() {
    const authenticatedFetch = getAuthenticatedFetch();
    
    const response = await authenticatedFetch('/api/hoc-phan', {
      method: 'GET',
    });

    if (response.ok) {
      const data = await response.json();
      setCourses(data.courses);
    }
    // Nếu response là 401 và không thể gia hạn token,
    // user sẽ tự động được chuyển đến /dang-nhap
  }

  async function registerCourse(courseId: string) {
    const authenticatedFetch = getAuthenticatedFetch();
    
    const response = await authenticatedFetch('/api/dang-ky-hoc-phan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ maHocPhan: courseId }),
    });

    if (response.ok) {
      // Đăng ký thành công
    }
  }

  return (
    // UI component
  );
}
```

### 3. Sử dụng ensureAuthenticated() trước khi thực hiện hành động

Khi bạn cần kiểm tra xác thực trước khi thực hiện một hành động (không phải API call).

```tsx
'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { setRouter, getClientAuthService } from '@/lib/auth/client';

export function ProtectedAction() {
  const router = useRouter();

  useEffect(() => {
    setRouter(router);
  }, [router]);

  async function handleProtectedAction() {
    const authService = getClientAuthService();
    const result = await authService.ensureAuthenticated();

    if (!result.ok) {
      // User sẽ được chuyển đến /dang-nhap tự động
      // Không cần xử lý thêm
      return;
    }

    // Tiếp tục với hành động được bảo vệ
    doSomethingProtected();
  }

  return (
    <button onClick={handleProtectedAction}>
      Thực hiện hành động
    </button>
  );
}
```

### 4. Tạo Custom Hook (khuyến nghị)

Để tránh lặp code thiết lập router, bạn có thể tạo custom hook:

```tsx
// src/hooks/useAuthenticatedFetch.ts
'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useCallback } from 'react';
import { setRouter, getAuthenticatedFetch, type AuthenticatedFetchFn } from '@/lib/auth/client';

export function useAuthenticatedFetch(): AuthenticatedFetchFn {
  const router = useRouter();

  useEffect(() => {
    setRouter(router);
  }, [router]);

  return useCallback(
    (input: RequestInfo | URL, init?: RequestInit) => {
      const authenticatedFetch = getAuthenticatedFetch();
      return authenticatedFetch(input, init);
    },
    []
  );
}
```

Sử dụng hook:

```tsx
'use client';

import { useAuthenticatedFetch } from '@/hooks/useAuthenticatedFetch';

export function MyComponent() {
  const authenticatedFetch = useAuthenticatedFetch();

  async function loadData() {
    const response = await authenticatedFetch('/api/protected-endpoint');
    // ...
  }

  return (
    // UI
  );
}
```

## Lưu ý quan trọng

### Khi nào KHÔNG cần sử dụng service này

1. **API đăng nhập** (`/api/dang-nhap`) - User chưa đăng nhập
2. **API đăng xuất** (`/api/dang-xuat`) - Luôn cần hoạt động
3. **API kiểm tra xác thực** (`/api/xac-thuc`) - Chỉ đọc trạng thái
4. **Các API công khai** - Không yêu cầu đăng nhập

### Khi nào CẦN sử dụng service này

1. **API yêu cầu đăng nhập** - Các endpoint được cấu hình trong `route-permissions.json`
2. **Hành động yêu cầu xác thực** - Trước khi thực hiện thao tác quan trọng

### Xử lý concurrent requests

Service tự động xử lý trường hợp nhiều request cùng gặp lỗi 401:
- Chỉ có một request gia hạn token được thực hiện
- Các request khác chờ kết quả của request đầu tiên
- Tránh race condition và request thừa

## API Reference

### `setRouter(router: IRouter): void`

Thiết lập router instance. Phải gọi trước khi sử dụng các function khác.

### `getClientAuthService(): ClientAuthService`

Lấy singleton instance của auth service.

**Throws:** Error nếu router chưa được thiết lập.

### `getAuthenticatedFetch(): AuthenticatedFetchFn`

Lấy function fetch đã được wrap với xử lý xác thực.

**Throws:** Error nếu router chưa được thiết lập.

### `resetAuthInstances(): void`

Reset tất cả singleton instances. Hữu ích cho testing hoặc khi user đăng xuất.

## Cấu trúc thư mục

```
src/lib/auth/client/
├── interfaces.ts          # Interfaces (Dependency Inversion)
├── SessionValidator.ts    # Kiểm tra phiên (Single Responsibility)
├── TokenRenewer.ts        # Gia hạn token (Single Responsibility)
├── LogoutHandler.ts       # Xử lý đăng xuất (Single Responsibility)
├── ClientAuthService.ts   # Điều phối chính
├── AuthenticatedFetch.ts  # Fetch wrapper
└── index.ts               # Public exports
```

## Nguyên tắc SOLID áp dụng

1. **Single Responsibility** - Mỗi class chỉ có một nhiệm vụ
2. **Open/Closed** - Mở rộng qua interfaces, đóng cho sửa đổi
3. **Liskov Substitution** - Các implementation có thể thay thế nhau
4. **Interface Segregation** - Interfaces nhỏ, tập trung
5. **Dependency Inversion** - Phụ thuộc vào abstractions, không phải concretions

