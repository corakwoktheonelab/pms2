"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/hooks/useAuth";

// Service interface
interface Service {
  id: string;
  nameZh: string;
  nameEn: string;
  badge: string;
  iconUrl: string;
  entry: string;
  kind: string;
  roles: string[];
  color: string;
}

// Dynamic service loading
const loadServicesConfig = async (): Promise<Service[]> => {
  return new Promise((resolve) => {
    // Load the services config script
    const script = document.createElement('script');
    script.src = '/config/services-config.js';
    script.onload = () => {
      // @ts-ignore
      resolve(window.ServicesConfig || []);
    };
    script.onerror = () => {
      console.error('Failed to load services config');
      resolve([]);
    };
    document.head.appendChild(script);
  });
};

// Filter services based on user role
const getFilteredServices = (services: Service[], userRole: string): Service[] => {
  return services.filter(service => 
    service.roles.includes(userRole) || service.roles.includes('all')
  );
};

// Mock data function
const getMockData = (serviceId: string, userRole: string, companyCode?: string) => {
  // Return mock data based on service ID and user role
  const mockDataMap: { [key: string]: any[] } = {
    'tenant-registry': [
      { companyCode: "ECTEST", tenantName: "EC Test Lab", status: "active", createdAt: "2026-01-15", contactEmail: "admin@ectest.com" },
      { companyCode: "LAB-A", tenantName: "Laboratory A", status: "active", createdAt: "2026-01-10", contactEmail: "admin@laba.com" },
    ],
    'tenant-licenses': [
      { companyCode: "ECTEST", licenseType: "Enterprise", status: "active", expiresAt: "2026-12-31", maxUsers: "50" },
      { companyCode: "LAB-A", licenseType: "Professional", status: "active", expiresAt: "2026-06-30", maxUsers: "25" },
    ],
    'schema-migrations': [
      { companyCode: "ECTEST", version: "v2.1.0", status: "applied", appliedAt: "2026-01-20 14:30:00", duration: "45s" },
      { companyCode: "LAB-A", version: "v2.0.5", status: "applied", appliedAt: "2026-01-18 09:15:00", duration: "32s" },
    ],
    'users': userRole === 'tenant_admin' ? [
      { email: `admin@${companyCode?.toLowerCase()}.com`, role: "tenant_admin", status: "active", lastLogin: "2026-01-28 10:30:00" },
      { email: `user1@${companyCode?.toLowerCase()}.com`, role: "tenant_user", status: "active", lastLogin: "2026-01-28 09:15:00" },
    ] : [],
    'projects': userRole === 'tenant_admin' ? [
      { projectId: "P-2026-001", name: "CRA Ready Package", status: "In Progress", createdAt: "2026-01-20", assignee: "user1@ectest.com" },
      { projectId: "P-2026-002", name: "EN 18031 Assessment", status: "Completed", createdAt: "2026-01-15", assignee: "user2@ectest.com" },
    ] : [],
    'my-projects': userRole === 'tenant_user' ? [
      { projectId: "P-2026-001", name: "CRA Ready Package", status: "In Progress", myRole: "Analyst", dueDate: "2026-02-15" },
      { projectId: "P-2026-003", name: "Security Assessment", status: "Review", myRole: "Lead", dueDate: "2026-02-28" },
    ] : [],
    'documents': userRole === 'tenant_user' ? [
      { documentId: "DOC-001", name: "Project Guidelines.pdf", type: "PDF", uploadedAt: "2026-01-25", size: "2.3 MB" },
      { documentId: "DOC-002", name: "Test Results.xlsx", type: "Excel", uploadedAt: "2026-01-26", size: "1.8 MB" },
    ] : [],
    'reports': userRole === 'tenant_admin' ? [
      { reportId: "RPT-001", name: "Monthly Summary", type: "Analytics", generatedAt: "2026-01-28", status: "Ready" },
      { reportId: "RPT-002", name: "User Activity", type: "Audit", generatedAt: "2026-01-27", status: "Ready" },
    ] : [],
    'tenant-registration-form': userRole === 'central_admin' ? [
      { companyCode: "ECTEST", organizationName: "EC Test Lab", contactEmail: "admin@ectest.com", licenseType: "Enterprise", status: "approved", submittedAt: "2026-01-15" },
      { companyCode: "LAB-A", organizationName: "Laboratory A", contactEmail: "admin@laba.com", licenseType: "Professional", status: "pending", submittedAt: "2026-01-20" },
    ] : [], // For tenant_admin, this will be handled by special form content
    'login-history': [], // This service should always use the HTML file, not mock data
  };
  return mockDataMap[serviceId] || [];
};

// Generate service HTML using the same pattern as service-launcher.html
function generateServiceHtml(service: Service, userRole: string, companyCode?: string) {
  // For services that have a URL, we should use iframe src
  if (service.entry && service.entry.startsWith('http')) {
    return null; // Will be handled by iframe src
  }

  // Only treat real UI page routes as iframe src.
  // API-like routes (/api/services/...) should render generated content to avoid GET 405/404 noise.
  const isUiPageRoute =
    Boolean(service.entry) &&
    (service.entry.endsWith('.html') ||
      service.entry.startsWith('/services/') ||
      service.entry.startsWith('services/'));
  if (isUiPageRoute) {
    return null; // Will be handled by iframe src
  }

  // For internal services, generate mock HTML similar to service-launcher.html
  const colorVar = service.color === "red" ? "#CB295D" : 
                   service.color === "teal" ? "#388083" : 
                   service.color === "purple" ? "#8B5CF6" :
                   service.color === "gray" ? "#6B7280" :
                   service.color === "green" ? "#10B981" :
                   service.color === "blue" ? "#3B82F6" :
                   service.color === "orange" ? "#F59E0B" :
                   "#3E4065";

  // Determine badge based on user role
  let badgeText = "Central Admin";
  if (userRole === "tenant_admin") {
    badgeText = "Tenant Admin";
  } else if (userRole === "tenant_user") {
    badgeText = "Tenant User";
  }

  // Base HTML template similar to service-launcher.html mockBaseShell
  const baseHtml = `
<!doctype html>
<html><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<style>
:root{--c-navy:#3E4065;--c-teal:#388083;--c-red:#CB295D;--c-purple:#8B5CF6;--c-gray:#6B7280;--stroke:rgba(62,64,101,.12);--muted:rgba(29,35,48,.65);}
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Arial,"Noto Sans TC";background:#fff;}
.header{padding:14px 16px;border-bottom:1px solid var(--stroke);display:flex;justify-content:space-between;align-items:center;}
.h1{font-weight:900;font-size:16px}
.badge{padding:6px 10px;border-radius:999px;border:1px solid rgba(62,64,101,.14);background:rgba(62,64,101,.06);font-weight:800}
.main{padding:16px}
.card{border:1px solid var(--stroke);border-radius:14px;padding:14px;background:rgba(255,255,255,.9);margin-bottom:12px}
.btn{padding:10px 12px;border-radius:12px;border:1px solid rgba(62,64,101,.14);background:${colorVar};color:#fff;font-weight:900;cursor:pointer}
.muted{color:var(--muted);font-size:12px;line-height:1.4}
table{width:100%;border-collapse:separate;border-spacing:0;margin-top:10px}
th,td{padding:10px;border-bottom:1px solid var(--stroke);text-align:left;font-size:13px}
th{font-size:12px;color:var(--muted);font-weight:900}
.status-active{color:#10B981;font-weight:700}
.status-inactive{color:#F59E0B;font-weight:700}
.status-suspended{color:#EF4444;font-weight:700}
.status-expired{color:#EF4444;font-weight:700}
.status-pending{color:#8B5CF6;font-weight:700}
.status-applied{color:#10B981;font-weight:700}
</style></head>
<body>
  <div class="header">
    <div class="h1">${service.nameEn}</div>
    <div class="badge">${badgeText}</div>
  </div>
  <div class="main">
    <div class="card">
      <div class="muted">This interface provides ${userRole === 'central_admin' ? 'system-wide administrative access' : userRole === 'tenant_admin' ? 'tenant administration capabilities' : 'user-level access'} to manage your organization's data.</div>
    </div>
    {{CONTENT}}
  </div>
  <script>
    // Add status styling
    document.querySelectorAll('td').forEach(cell => {
      const text = cell.textContent.toLowerCase();
      if (text === 'active') cell.className = 'status-active';
      else if (text === 'inactive') cell.className = 'status-inactive';
      else if (text === 'suspended') cell.className = 'status-suspended';
      else if (text === 'expired') cell.className = 'status-expired';
      else if (text === 'pending') cell.className = 'status-pending';
      else if (text === 'applied') cell.className = 'status-applied';
    });
  </script>
</body></html>`;

  // Generate service-specific content
  let serviceContent = "";
  
  // Generate table content for services that don't have HTML files
  const mockData = getMockData(service.id, userRole, companyCode);
  if (mockData.length > 0) {
    const firstItem = mockData[0];
    const headers = Object.keys(firstItem);
    const headerRow = headers.map(h => `<th>${h.charAt(0).toUpperCase() + h.slice(1).replace(/([A-Z])/g, ' $1')}</th>`).join('');
    const dataRows = mockData.map((item: any) => 
      `<tr>${headers.map(h => `<td>${item[h] || 'N/A'}</td>`).join('')}</tr>`
    ).join('');
    
    serviceContent = `
      <div class="card">
        <div style="font-weight:900;margin-bottom:10px">${service.nameEn} Data</div>
        <table>
          <thead><tr>${headerRow}</tr></thead>
          <tbody>${dataRows}</tbody>
        </table>
      </div>
    `;
  }

  // Add action buttons
  serviceContent += `
    <div class="card">
      <button class="btn" onclick="alert('Export to CSV')">Export Data</button>
      <div style="height:12px"></div>
      <div class="muted">Tip: Use filters and search to find specific records. Click Export to download data as CSV.</div>
    </div>
  `;

  return baseHtml.replace('{{CONTENT}}', serviceContent);
}

// SVG Icons
const svgIcons = {
  building: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V5a2 2 0 0 1 2-2h6v17"/><path d="M14 20V9a2 2 0 0 1 2-2h4v13"/><path d="M8 7h2"/><path d="M8 11h2"/><path d="M8 15h2"/><path d="M16 11h2"/><path d="M16 15h2"/></svg>`,
  grid: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h7v7H4z"/><path d="M13 6h7v7h-7z"/><path d="M4 15h7v5H4z"/><path d="M13 15h7v5h-7z"/></svg>`,
  users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"/><path d="M22 21v-2a3.2 3.2 0 0 0-2.3-3.1"/><path d="M16 3.2a4 4 0 0 1 0 7.8"/></svg>`,
  gear: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z"/><path d="M19.4 15a7.8 7.8 0 0 0 .1-1 7.8 7.8 0 0 0-.1-1l2-1.6-2-3.4-2.4 1a8 8 0 0 0-1.7-1L15 4h-6l-.3 2.4a8 8 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6a7.8 7.8 0 0 0-.1 1 7.8 7.8 0 0 0 .1 1l-2 1.6 2 3.4 2.4-1a8 8 0 0 0 1.7 1L9 20h6l.3-2.4a8 8 0 0 0 1.7-1l2.4 1 2-3.4-2-1.6z"/></svg>`,
  history: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>`,
  key: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>`,
  database: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4.03 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4.03 3 9 3s9-1.34 9-3"/></svg>`,
  folder: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`,
  chart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M18.7 8l-5.1 5.2-2.8-2.7L7 14.3"/></svg>`,
  file: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>`,
  form: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/></svg>`,
  lims: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`,
  report: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>`,
};

export default function DashboardPage() {
  const { user, isLoading, isAuthenticated, logout, requireAuth } = useAuth();
  const [filteredServices, setFilteredServices] = useState<Service[]>([]);
  const [openWindows, setOpenWindows] = useState<Map<string, any>>(new Map());
  const [zIndex, setZIndex] = useState(10);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [servicesLoading, setServicesLoading] = useState(true);
  const [dragState, setDragState] = useState<{
    isDragging: boolean;
    windowId: string | null;
    startX: number;
    startY: number;
    startLeft: number;
    startTop: number;
  }>({
    isDragging: false,
    windowId: null,
    startX: 0,
    startY: 0,
    startLeft: 0,
    startTop: 0,
  });
  const openWindowsRef = useRef(openWindows);
  const dragStateRef = useRef(dragState);
  const zIndexRef = useRef(zIndex);

  useEffect(() => {
    openWindowsRef.current = openWindows;
  }, [openWindows]);

  useEffect(() => {
    dragStateRef.current = dragState;
  }, [dragState]);

  useEffect(() => {
    zIndexRef.current = zIndex;
  }, [zIndex]);

  useEffect(() => {
    requireAuth();
  }, [isAuthenticated, requireAuth]);

  // Load services configuration
  useEffect(() => {
    const loadServices = async () => {
      setServicesLoading(true);
      try {
        const servicesConfig = await loadServicesConfig();
        
        if (user?.role) {
          const filtered = getFilteredServices(servicesConfig, user.role);
          setFilteredServices(filtered);
        }
      } catch (error) {
        console.error('Failed to load services:', error);
      } finally {
        setServicesLoading(false);
      }
    };

    if (user?.role) {
      loadServices();
    }
  }, [user?.role]);

  // Update clock
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const issueServiceTicket = async (serviceKey: string): Promise<string | null> => {
      const normalizedServiceKey = String(serviceKey || '').trim();
      if (!normalizedServiceKey) return null;

      try {
        const response = await fetch('/api/auth/session-ticket', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ serviceKey: normalizedServiceKey }),
        });

        const data = await response.json().catch(() => null) as
          | { ticket?: string; data?: { ticket?: string } }
          | null;
        const ticket = String(data?.ticket || data?.data?.ticket || '').trim();
        if (!response.ok || !ticket) {
          return null;
        }
        return ticket;
      } catch {
        return null;
      }
    };

    const onMessage = async (event: MessageEvent) => {
      const data = (event.data || {}) as {
        type?: string;
        action?: string;
        payload?: { serviceKey?: string };
      };
      if (data.type !== 'theone:shell' || data.action !== 'auth:request') {
        return;
      }

      const serviceKey = String(data.payload?.serviceKey || '').trim();
      if (!serviceKey) return;

      const ticket = await issueServiceTicket(serviceKey);
      const sourceWindow = event.source as WindowProxy | null;
      if (!ticket || !sourceWindow || typeof sourceWindow.postMessage !== 'function') {
        return;
      }

      sourceWindow.postMessage(
        {
          type: 'theone:service',
          action: 'auth',
          payload: { serviceKey, ticket },
        },
        '*',
      );
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const getRoleDisplayName = (role: string) => {
    switch (role) {
      case 'central_admin':
        return 'Central Admin';
      case 'tenant_admin':
        return 'Tenant Admin';
      case 'tenant_user':
        return 'Tenant User';
      default:
        return role;
    }
  };

  const getServiceIcon = (iconUrl: string) => {
    // Extract icon name from URL (e.g., "icons/history.svg" -> "history")
    const iconName = iconUrl.split('/').pop()?.replace('.svg', '') || 'grid';
    return svgIcons[iconName as keyof typeof svgIcons] || svgIcons.grid;
  };

  const resolveImageIconUrl = (iconUrl: string) => {
    const value = String(iconUrl || '').trim();
    if (!value) return '';
    if (/^(data:|https?:\/\/)/i.test(value)) return value;
    if (value.startsWith('/services/') || value.startsWith('/assets/')) {
      return value;
    }
    return '';
  };

  const renderServiceIcon = (iconUrl: string, color: string, sizeClassName: string) => {
    const imageSrc = resolveImageIconUrl(iconUrl);
    if (imageSrc) {
      return (
        <img
          src={imageSrc}
          alt=""
          draggable={false}
          className={`${sizeClassName} object-contain`}
        />
      );
    }

    return (
      <div
        className={sizeClassName}
        style={{ color: getColorValue(color) }}
        dangerouslySetInnerHTML={{ __html: getServiceIcon(iconUrl) }}
      />
    );
  };

  const getColorValue = (color: string) => {
    const colorMap: { [key: string]: string } = {
      red: "#CB295D",
      teal: "#388083",
      purple: "#8B5CF6",
      gray: "#6B7280",
      green: "#10B981",
      blue: "#3B82F6",
      orange: "#F59E0B",
      navy: "#3E4065"
    };
    return colorMap[color] || "#3E4065";
  };

  const getNextZIndex = () => {
    const nextZIndex = zIndexRef.current + 1;
    zIndexRef.current = nextZIndex;
    setZIndex(nextZIndex);
    return nextZIndex;
  };

  const stopDragging = () => {
    const idleState = {
      isDragging: false,
      windowId: null,
      startX: 0,
      startY: 0,
      startLeft: 0,
      startTop: 0,
    };
    dragStateRef.current = idleState;
    setDragState(idleState);
  };

  const bringWindowToFront = (windowId: string) => {
    const nextZIndex = getNextZIndex();
    setOpenWindows((prev) => {
      const windowData = prev.get(windowId);
      if (!windowData) return prev;

      const nextMap = new Map(prev);
      nextMap.set(windowId, { ...windowData, zIndex: nextZIndex });
      return nextMap;
    });
  };

  const createSsoBridge = async (serviceKey: string): Promise<string | null> => {
    try {
      const res = await fetch('/api/sso/bridge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ serviceKey, targetService: serviceKey }),
      });

      if (!res.ok) {
        console.error('[SSO Bridge] Failed to create bridge:', res.status);
        return null;
      }

      const data = await res.json();
      const bridgeId = data?.bridgeId;
      if (!bridgeId) {
        console.error('[SSO Bridge] No bridgeId in response');
        return null;
      }

      console.log(`[SSO Bridge] Created bridge ${bridgeId} for ${serviceKey}`);
      return bridgeId;
    } catch (err) {
      console.error('[SSO Bridge] Error creating bridge:', err);
      return null;
    }
  };

  const openService = (service: Service) => {
    // If already open, focus it
    if (openWindows.has(service.id)) {
      bringWindowToFront(service.id);
      return;
    }

    // For external services, open in new tab
    if (service.kind === 'external') {
      window.open(service.entry, '_blank');
      return;
    }

    // For CRA services, create SSO bridge first
    const serviceId = (service.id || '').toLowerCase();
    const entry = (service.entry || '').toLowerCase();
    const isCraService =
      serviceId.includes('cra') ||
      serviceId.includes('consultancy') ||
      entry.includes('41006') ||
      entry.includes('41016');
    
    if (isCraService) {
      const serviceKey = 'consultancy-portal';
      
      createSsoBridge(serviceKey).then((bridgeId) => {
        if (!bridgeId) {
          console.error('[SSO Bridge] Missing bridgeId, skip opening CRA window');
          return;
        }

        let url = service.entry || '';
        const sep = url.includes('?') ? '&' : '?';
        url = url + sep + `auth-bridge-id=${encodeURIComponent(bridgeId)}`;

        const newWindow = {
          id: service.id,
          title: service.nameEn,
          badge: service.badge,
          icon: service.iconUrl,
          color: service.color,
          url,
          userRole: user?.role || 'tenant_user',
          zIndex: getNextZIndex(),
          left: Math.max(24, 120 + Math.random() * 160),
          top: Math.max(24, 110 + Math.random() * 120),
          width: Math.min(980, window.innerWidth - 80),
          height: Math.min(620, window.innerHeight - 200),
        };

        setOpenWindows((prev) => {
          const nextMap = new Map(prev);
          nextMap.set(service.id, newWindow);
          return nextMap;
        });
      });
      return;
    }

    // Create new window for non-CRA internal services
    const newWindow = {
      id: service.id,
      title: service.nameEn,
      badge: service.badge,
      icon: service.iconUrl,
      color: service.color,
      url: service.entry,
      userRole: user?.role || 'tenant_user',
      zIndex: getNextZIndex(),
      left: Math.max(24, 120 + Math.random() * 160),
      top: Math.max(24, 110 + Math.random() * 120),
      width: Math.min(980, window.innerWidth - 80),
      height: Math.min(620, window.innerHeight - 200),
    };

    setOpenWindows((prev) => {
      const nextMap = new Map(prev);
      nextMap.set(service.id, newWindow);
      return nextMap;
    });
  };

  const closeWindow = (serviceId: string) => {
    if (dragStateRef.current.windowId === serviceId) {
      stopDragging();
    }

    setOpenWindows((prev) => {
      const newMap = new Map(prev);
      newMap.delete(serviceId);
      return newMap;
    });
  };

  const handleMouseDown = (e: React.MouseEvent, windowId: string) => {
    if (e.button !== 0) return;

    const target = e.target as HTMLElement | null;
    if (target?.closest("[data-window-control='true']")) {
      return;
    }

    const windowData = openWindowsRef.current.get(windowId);
    if (!windowData) return;

    e.preventDefault();
    const nextDragState = {
      isDragging: true,
      windowId,
      startX: e.clientX,
      startY: e.clientY,
      startLeft: windowData.left,
      startTop: windowData.top,
    };
    dragStateRef.current = nextDragState;
    setDragState(nextDragState);

    // Bring window to front
    bringWindowToFront(windowId);
  };

  const handleMouseMove = (e: MouseEvent) => {
    const activeDrag = dragStateRef.current;
    if (!activeDrag.isDragging || !activeDrag.windowId) return;

    const deltaX = e.clientX - activeDrag.startX;
    const deltaY = e.clientY - activeDrag.startY;
    const newLeft = Math.max(0, Math.min(window.innerWidth - 400, activeDrag.startLeft + deltaX));
    const newTop = Math.max(0, Math.min(window.innerHeight - 300, activeDrag.startTop + deltaY));

    setOpenWindows((prev) => {
      const windowData = prev.get(activeDrag.windowId!);
      if (!windowData) return prev;

      const nextMap = new Map(prev);
      nextMap.set(activeDrag.windowId!, {
        ...windowData,
        left: newLeft,
        top: newTop,
      });
      return nextMap;
    });
  };

  const handleMouseUp = () => {
    stopDragging();
  };

  // Add global mouse event listeners for dragging
  useEffect(() => {
    if (dragState.isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      window.addEventListener('blur', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
        window.removeEventListener('blur', handleMouseUp);
      };
    }
  }, [dragState]);

  const minimizeWindow = (windowId: string) => {
    const windowData = openWindows.get(windowId);
    if (!windowData) return;

    // Toggle minimize state
    const isMinimized = windowData.isMinimized || false;
    
    if (!isMinimized) {
      // Count how many windows are already minimized to calculate position
      const minimizedWindows = Array.from(openWindows.values()).filter(w => w.isMinimized && w.id !== windowId);
      const minimizedCount = minimizedWindows.length;
      
      // Simple positioning: arrange horizontally from left to right
      const minimizedWidth = 250;
      const minimizedHeight = 48;
      const spacing = 8;
      const startX = 24;
      const bottomY = window.innerHeight - 100; // Fixed position from bottom
      
      // Calculate position - if it goes off screen, wrap to next row
      let leftPosition = startX + (minimizedCount * (minimizedWidth + spacing));
      let topPosition = bottomY;
      
      // Check if it would go off screen
      if (leftPosition + minimizedWidth > window.innerWidth - 24) {
        // Wrap to next row
        const windowsPerRow = Math.floor((window.innerWidth - 48) / (minimizedWidth + spacing));
        const row = Math.floor(minimizedCount / windowsPerRow);
        const col = minimizedCount % windowsPerRow;
        
        leftPosition = startX + (col * (minimizedWidth + spacing));
        topPosition = bottomY - (row * (minimizedHeight + spacing));
      }
      
      // Ensure it stays on screen
      const finalLeft = Math.max(24, Math.min(leftPosition, window.innerWidth - minimizedWidth - 24));
      const finalTop = Math.max(100, topPosition); // Don't go too high
      
      console.log(`Minimizing window ${windowId} to position: left=${finalLeft}, top=${finalTop}`);
      
      // Minimizing: store current dimensions and position, then minimize
      setOpenWindows((prev) => {
        const nextMap = new Map(prev);
        nextMap.set(windowId, {
          ...windowData,
          isMinimized: true,
          originalWidth: windowData.width,
          originalHeight: windowData.height,
          originalLeft: windowData.left,
          originalTop: windowData.top,
          width: minimizedWidth,
          height: minimizedHeight,
          left: finalLeft,
          top: finalTop,
        });
        return nextMap;
      });
    } else {
      // Restoring: use stored original dimensions and bring to front
      console.log(`Restoring window ${windowId} and bringing to front`);
      const newZIndex = getNextZIndex();
      setOpenWindows((prev) => {
        const nextMap = new Map(prev);
        nextMap.set(windowId, {
          ...windowData,
          isMinimized: false,
          width: windowData.originalWidth || 980,
          height: windowData.originalHeight || 620,
          left: windowData.originalLeft || 120,
          top: windowData.originalTop || 110,
          zIndex: newZIndex, // Bring to front
        });
        return nextMap;
      });
    }
  };

  const maximizeWindow = (windowId: string) => {
    const windowData = openWindows.get(windowId);
    if (!windowData) return;

    const isMaximized = windowData.width === window.innerWidth - 48;
    
    setOpenWindows((prev) => {
      const nextMap = new Map(prev);
      nextMap.set(windowId, {
        ...windowData,
        left: isMaximized ? Math.max(24, 120 + Math.random() * 160) : 24,
        top: isMaximized ? Math.max(24, 110 + Math.random() * 120) : 24,
        width: isMaximized ? Math.min(980, window.innerWidth - 80) : window.innerWidth - 48,
        height: isMaximized ? Math.min(620, window.innerHeight - 200) : window.innerHeight - 120,
      });
      return nextMap;
    });
  };

  if (isLoading || servicesLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading services...</div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <div className="min-h-screen overflow-hidden" style={{
      background: `radial-gradient(1100px 600px at 20% 0%, rgba(56,128,131,.18), transparent 60%),
                   radial-gradient(900px 520px at 90% 12%, rgba(203,41,93,.12), transparent 55%),
                   linear-gradient(180deg, #fbfcff, #f6f8fb)`
    }}>
      {/* Desktop */}
      <div className="relative h-screen pb-14 p-6 overflow-hidden">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-4 p-3 border border-gray-200 rounded-2xl bg-white/75 backdrop-blur-sm shadow-lg">
          {/* Brand */}
          <div className="flex items-center gap-3 min-w-80">
            <div className="w-9 h-9 rounded-xl bg-gray-100 border border-gray-200 flex items-center justify-center overflow-hidden">
              <img 
                src="/assets/logo.png" 
                alt="logo"
                className="w-full h-full object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  e.currentTarget.parentElement!.innerHTML = '<span class="text-lg font-bold text-gray-600">#</span>';
                }}
              />
            </div>
            <div>
              <div className="font-extrabold text-lg tracking-wide">THE ONE · LIMS Admin</div>
              <div className="text-xs text-gray-500 -mt-1">Service Launcher - Database: {user.companyCode}</div>
            </div>
          </div>

          {/* Search */}
          <div className="flex-1 flex items-center gap-3 px-3 py-2 rounded-full border border-gray-200 bg-white/90">
            <span className="text-gray-400">🔎</span>
            <input 
              className="flex-1 bg-transparent border-none outline-none text-sm"
              placeholder="Search services... (e.g., Users / Customers / Settings)"
            />
          </div>

          {/* User Info */}
          <div className="flex items-center gap-4">
            <div className="px-3 py-2 rounded-full border border-gray-300 bg-gray-100 text-sm font-bold text-gray-700">
              Role: {getRoleDisplayName(user.role)}
            </div>
            <button
              onClick={logout}
              className="px-4 py-2 rounded-full border border-red-300 bg-red-100 text-red-700 font-bold text-sm hover:bg-red-200 transition-colors"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Service Icons Grid */}
        <div className="mt-6 flex flex-wrap gap-6 p-2">
          {filteredServices.map((service) => (
            <div
              key={service.id}
              className="w-32 p-3 rounded-2xl border border-transparent cursor-pointer transition-all duration-150 hover:bg-white/70 hover:border-gray-200 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0"
              onClick={() => openService(service)}
              onDoubleClick={() => openService(service)}
            >
              <div className="w-14 h-14 rounded-2xl border border-gray-200 bg-white/80 flex items-center justify-center mx-auto mb-2">
                {renderServiceIcon(service.iconUrl, service.color, "w-12 h-12")}
              </div>
              <div className="text-center font-bold text-sm">{service.nameEn}</div>
              <div className="text-center text-xs text-gray-500 mt-1">{service.badge}</div>
            </div>
          ))}
        </div>

        {/* Windows */}
        <div className="absolute inset-0 top-24 pointer-events-none">
          {Array.from(openWindows.values()).map((windowData) => (
            <div
              key={windowData.id}
              className="absolute rounded-2xl border border-gray-300 shadow-2xl bg-white/90 backdrop-blur-sm overflow-hidden pointer-events-auto flex flex-col"
              style={{
                left: `${windowData.left}px`,
                top: `${windowData.top}px`,
                width: `${windowData.width}px`,
                height: `${windowData.height}px`,
                zIndex: windowData.zIndex,
              }}
              onMouseDown={(event) => {
                const target = event.target as HTMLElement | null;
                if (target?.closest("[data-window-header='true']")) {
                  return;
                }
                bringWindowToFront(windowData.id);
              }}
            >
              {/* Window Header */}
              <div 
                data-window-header="true"
                className="h-12 flex items-center justify-between px-3 border-b border-gray-200 bg-gradient-to-r from-teal-50 to-white/65 cursor-move select-none"
                onMouseDown={(e) => handleMouseDown(e, windowData.id)}
              >
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg border border-gray-200 bg-white/90 flex items-center justify-center">
                    {renderServiceIcon(windowData.icon, windowData.color, "w-5 h-5")}
                  </div>
                  <span className="font-extrabold">{windowData.title}</span>
                  <span className="px-2 py-1 rounded-full border border-gray-300 bg-gray-100 text-xs font-bold text-gray-700">
                    {windowData.badge}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    type="button"
                    data-window-control="true"
                    onMouseDown={(event) => event.stopPropagation()}
                    onClick={(event) => {
                      event.stopPropagation();
                      minimizeWindow(windowData.id);
                    }}
                    className="w-8 h-7 rounded-lg border border-gray-300 bg-white/80 flex items-center justify-center hover:-translate-y-0.5 transition-transform"
                    title="Minimize"
                  >
                    —
                  </button>
                  <button 
                    type="button"
                    data-window-control="true"
                    onMouseDown={(event) => event.stopPropagation()}
                    onClick={(event) => {
                      event.stopPropagation();
                      maximizeWindow(windowData.id);
                    }}
                    className="w-8 h-7 rounded-lg border border-gray-300 bg-white/80 flex items-center justify-center hover:-translate-y-0.5 transition-transform"
                    title="Maximize/Restore"
                  >
                    ▢
                  </button>
                  <button 
                    type="button"
                    data-window-control="true"
                    onMouseDown={(event) => event.stopPropagation()}
                    onClick={(event) => {
                      event.stopPropagation();
                      closeWindow(windowData.id);
                    }}
                    className="w-8 h-7 rounded-lg border border-red-300 bg-white/80 flex items-center justify-center hover:bg-red-100 hover:-translate-y-0.5 transition-all"
                    title="Close"
                  >
                    ×
                  </button>
                </div>
              </div>

              {/* Window Body */}
              {!windowData.isMinimized && (
                <div className="flex-1 bg-white/90 overflow-hidden">
                  <iframe
                    className={`w-full h-full border-none bg-white ${
                      dragState.isDragging && dragState.windowId === windowData.id ? 'pointer-events-none' : ''
                    }`}
                    src={(() => {
                      // For external URLs, use them directly
                      if (windowData.url && windowData.url.startsWith('http')) {
                        return windowData.url;
                      }
                      
                      // For internal services, check if generateServiceHtml returns null
                      const service = filteredServices.find(s => s.id === windowData.id);
                      if (service) {
                        const generatedHtml = generateServiceHtml(
                          service,
                          windowData.userRole || 'tenant_user',
                          user?.companyCode
                        );
                        
                        // If generateServiceHtml returns null, use the service entry URL
                        if (generatedHtml === null && service.entry) {
                          return service.entry;
                        }
                      }
                      
                      return undefined;
                    })()}
                    srcDoc={(() => {
                      // Only use srcDoc for internal services that have generated HTML
                      if (windowData.url && windowData.url.startsWith('http')) {
                        return undefined;
                      }
                      
                      const service = filteredServices.find(s => s.id === windowData.id);
                      if (service) {
                        const generatedHtml = generateServiceHtml(
                          service,
                          windowData.userRole || 'tenant_user',
                          user?.companyCode
                        );
                        
                        // Only return generated HTML if it's not null
                        return generatedHtml || undefined;
                      }
                      
                      return undefined;
                    })()}
                    sandbox="allow-scripts allow-forms allow-same-origin"
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Taskbar */}
      <div className="fixed bottom-0 left-0 right-0 h-14 flex items-center justify-between px-3 border-t border-gray-200 bg-white/75 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-2 rounded-full border border-gray-300 bg-white/80 cursor-pointer font-extrabold text-gray-700">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 shadow-lg shadow-red-200"></span>
            Start
          </div>
          <div className="flex items-center gap-2 ml-2">
            {Array.from(openWindows.values()).map((windowData) => (
              <div
                key={windowData.id}
                className={`max-w-60 px-3 py-2 rounded-full border font-extrabold cursor-pointer text-sm truncate ${
                  windowData.isMinimized 
                    ? 'border-gray-300 bg-gray-100 text-gray-600' 
                    : 'border-teal-300 bg-teal-100 text-teal-700'
                }`}
                onClick={() => minimizeWindow(windowData.id)}
                title={windowData.isMinimized ? `Restore ${windowData.title}` : `Minimize ${windowData.title}`}
              >
                {windowData.title}
              </div>
            ))}
          </div>
        </div>
        <div className="text-xs text-gray-500">
          {currentTime.toLocaleTimeString()} · {currentTime.toLocaleDateString()}
        </div>
      </div>
    </div>
  );
}
