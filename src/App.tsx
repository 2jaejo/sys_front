import { useCallback, useEffect, useState, useMemo, useRef } from 'react'
import Navbar from './components/Navbar'
import SidebarTree from './components/Sidebar'
import TabBar from './components/TabBar'
import './App.css'
import { ThemeContext, type AppTheme } from './context/ThemeContext'
import { pageComponents } from './utils/pageRegistry.tsx'
import type { SidebarItem } from './components/Sidebar'
import { ActivePageContext } from './context/ActivePageContext'
import axiosInstance from './utils/Axios'
import LoginPage from './pages/auth/LoginPage.tsx'
import { useAuth } from './context/AuthContext';
import Modal from '@/components/Modal';


// ── 타입 정의 ─────────────────────────────────────────────
interface OpenWindow {
	id: string
	title: string
	icon?: string
	content: string
	zIndex: number
	isMinimized?: boolean
}

// DB에서 오는 메뉴 레코드 형태
interface MenuNode {
	id: string
	parentId: string | null
	label: string
	icon?: string
	isPage?: boolean // true면 페이지, false/undefined면 그룹
}

// ── flat 메뉴 데이터를 SidebarItem 트리로 변환 ────────────
const buildSidebarTree = (
	nodes: MenuNode[],
	openWindow: (title: string, icon: string, componentKey: string) => void,
): SidebarItem[] => {
	const byId = new Map<string, SidebarItem>()

	nodes.forEach((node) => {
		const isPage = node.isPage ?? true
		byId.set(node.id, {
			id: node.id,
			label: node.label,
			icon: node.icon,
			items: [],
			...(isPage
				? {
					onClick: () =>
						openWindow(node.label, node.icon ?? '📄', node.id),
				}
				: {}),
		})
	})

	const roots: SidebarItem[] = []

	nodes.forEach((node) => {
		const item = byId.get(node.id)!
		if (node.parentId) {
			const parent = byId.get(node.parentId)
			if (parent) {
				if (!parent.items) parent.items = []
				parent.items.push(item)
			}
		} else {
			roots.push(item)
		}
	})

	return roots
}

function App() {
	// ── 인증 상태 ────────────────────────────────────────────
	const { isAuthenticated, setIsAuthenticated } = useAuth();

	// 토큰에서 userId 파싱 (localStorage accessToken → JWT payload)
	const [userId, setUserId] = useState<string>(() => {
		const token = localStorage.getItem('accessToken');
		if (!token) return 'guest';
		try {
			const payload = JSON.parse(atob(token.split('.')[1]));
			return payload.id;
		} catch { return 'guest'; }
	});

	// 확인 모달 ref
	const modalRef: any = useRef(null);

	// 로그인 상태가 바뀌면 userId 재파싱
	useEffect(() => {
		const token = localStorage.getItem('accessToken');
		if (!token) { setUserId('guest'); return; }
		try {
			const payload = JSON.parse(atob(token.split('.')[1]));
			setUserId(payload.id);
		} catch { setUserId('guest'); }
	}, [isAuthenticated]);

	// userId 확정 후 localStorage에서 열린 탭/활성탭 복원
	useEffect(() => {
		if (userId === 'guest') return;
		try {
			const raw = localStorage.getItem(`ui:windows:${userId}`);
			if (raw) {
				const parsed = JSON.parse(raw) as OpenWindow[];
				if (Array.isArray(parsed)) setWindows(parsed);
			} else {
				setWindows(defaultWindows);
			}

			const activeRaw = localStorage.getItem(`ui:activeWindowId:${userId}`);
			if (activeRaw) setActiveWindowId(activeRaw);
			else setActiveWindowId('dashboard');

		} catch {
			setWindows(defaultWindows);
			setActiveWindowId('dashboard');
		}
	}, [userId]);

	// ── 로그인 / 로그아웃 핸들러 ─────────────────────────────
	const handleLoginSuccess = () => {
		setIsAuthenticated(true);
	};

	const handleLogout = () => {
		localStorage.removeItem('accessToken');
		setIsAuthenticated(false);
	};

	// ── 테마 ─────────────────────────────────────────────────
	const [theme, setTheme] = useState<AppTheme>('light')
	const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
	const [isMobile, setIsMobile] = useState(false)
	const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
	// const [cpName, setCpName] = useState<string>('');
	const [sysName, setSysName] = useState<string>('');

	useEffect(() => {
		document.documentElement.setAttribute('data-theme', theme)
	}, [theme])

	const toggleTheme = () => {
		setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
	}

	useEffect(() => {
		const mediaQuery = window.matchMedia('(max-width: 768px)')
		const handleChange = (event: MediaQueryListEvent) => {
			setIsMobile(event.matches)
		}

		setIsMobile(mediaQuery.matches)
		mediaQuery.addEventListener('change', handleChange)

		return () => {
			mediaQuery.removeEventListener('change', handleChange)
		}
	}, [])

	useEffect(() => {
		if (!isMobile) {
			setIsMobileSidebarOpen(false)
		}
	}, [isMobile])

	// ── 탭(창) 상태 — localStorage 지속 저장 ─────────────────
	const WINDOWS_KEY = `ui:windows:${userId}`
	const ACTIVE_KEY = `ui:activeWindowId:${userId}`
	const MAXZ_KEY = `ui:maxZIndex:${userId}`

	const defaultWindows: OpenWindow[] = [
		{ id: 'dashboard', title: '대시보드', icon: '📚', content: 'Dashboard', zIndex: 1 },
	]

	const [windows, setWindows] = useState<OpenWindow[]>(() => {
		try {
			const raw = localStorage.getItem(WINDOWS_KEY)
			if (raw) {
				const parsed = JSON.parse(raw) as OpenWindow[]
				return Array.isArray(parsed) && parsed.length >= 0 ? parsed : defaultWindows
			}
		} catch { /* ignore */ }
		return defaultWindows
	})

	const [activeWindowId, setActiveWindowId] = useState<string>(() => {
		try {
			const raw = localStorage.getItem(ACTIVE_KEY)
			if (raw) return raw
		} catch { /* ignore */ }
		return 'dashboard'
	})

	const [maxZIndex, setMaxZIndex] = useState<number>(() => {
		try {
			const raw = localStorage.getItem(MAXZ_KEY)
			const num = raw ? Number(raw) : NaN
			return Number.isFinite(num) ? num : 2
		} catch {
			return 2
		}
	})

	// 탭/actived 상태가 바뀔 때마다 localStorage에 저장
	useEffect(() => {
		try {
			localStorage.setItem(WINDOWS_KEY, JSON.stringify(windows))
			localStorage.setItem(ACTIVE_KEY, activeWindowId ?? '')
			localStorage.setItem(MAXZ_KEY, String(maxZIndex))
		} catch { /* ignore */ }
	}, [windows, activeWindowId, maxZIndex, isAuthenticated])

	// ── 로그인 완료 후 회사 정보 & 메뉴 로딩 ─────────────────
	useEffect(() => {
		if (!isAuthenticated) return;

		// 회사 정보 조회 (타이틀, 사이드바 상단 표시용)
		axiosInstance
			.post('/api/getCompany')
			.then((res) => {
				if (res) {
					// setCpName(res.data[0].company_name || 'test');
					setSysName(res.data[0].company_name || 'test');
					document.title = res.data[0].company_name || 'test';
				}
			})

		// fallback 메뉴 (API 실패 또는 빈 응답 시 사용)
		const fallbackMenu: MenuNode[] = [
			{ id: 'DashboardPage', parentId: null, label: '대시보드', icon: '📚', isPage: true },
		]

		// 메뉴 목록 조회 → 사이드바 트리 생성
		axiosInstance
			// 260427 이승형 260427 이승형 260427 이승형 260427 이승형 260427 이승형 260427 이승형 260427 이승형 260427 이승형
			.get(`/api/getMenuListByGroup`)
			// 260427 이승형 260427 이승형 260427 이승형 260427 이승형 260427 이승형 260427 이승형 260427 이승형 260427 이승형
			.then((res) => {
				const apiMenu: MenuNode[] = (Array.isArray(res.data) ? res.data : []).map((el: any) => ({
					id: String(el.menu_id ?? el.id ?? ''),
					parentId: el.parent_id ?? null,
					label: String(el.menu_nm ?? el.menu ?? el.label ?? ''),
					icon: el.icon ?? '📄',
					isPage: Boolean(el.is_page ?? false),
				}))

				const menuToUse = apiMenu.length > 0 ? apiMenu : fallbackMenu
				const tree = buildSidebarTree(menuToUse, openWindow)
				setSidebarItems(tree)
			})
			.catch((error) => {
				console.error('Error fetching menu:', error)
				// 에러 시 fallback 메뉴 사용
				const tree = buildSidebarTree(fallbackMenu, openWindow)
				setSidebarItems(tree)
			})

	}, [isAuthenticated])

	// ── 탭(창) 조작 ──────────────────────────────────────────
	// 창 열기 — 이미 열려있으면 앞으로 가져오고, 없으면 새 탭 추가
	const openWindow = useCallback((title: string, icon: string, contentType: string) => {
		setMaxZIndex(prevMaxZ => {
			const newZ = prevMaxZ + 1;
			setWindows(prev => {
				const existing = prev.find((w) => w.content === contentType);
				if (existing) {
					setActiveWindowId(existing.id);
					return prev.map((w) =>
						w.id === existing.id ? { ...w, zIndex: newZ, isMinimized: false } : w,
					);
				}
				const newId = `window-${Date.now()}`;
				const newWindow: OpenWindow = { id: newId, title, icon, content: contentType, zIndex: newZ };
				setActiveWindowId(newId);
				return [...prev, newWindow];
			});
			return newZ;
		});
	}, [])

	const [sidebarItems, setSidebarItems] = useState<SidebarItem[]>([])

	// 창 닫기
	const closeWindow = (id: string) => {
		const newWindows = windows.filter((w) => w.id !== id)
		setWindows(newWindows)
		if (activeWindowId === id) {
			setActiveWindowId(newWindows.length > 0 ? newWindows[newWindows.length - 1].id : '')
		}
	}

	// 창 최소화 / 복원
	const toggleMinimize = (id: string) => {
		const window = windows.find(w => w.id === id)
		if (!window) return

		const isCurrentlyMinimized = window.isMinimized
		const willMinimize = !isCurrentlyMinimized

		setWindows(windows.map((w) =>
			w.id === id ? { ...w, isMinimized: !w.isMinimized } : w
		))

		// 활성 창을 최소화하면 다음으로 z-index가 높은 비최소화 창을 활성화
		if (willMinimize && activeWindowId === id) {
			const nextActive = windows
				.filter((w) => w.id !== id && !w.isMinimized)
				.sort((a, b) => b.zIndex - a.zIndex)[0]
			setActiveWindowId(nextActive ? nextActive.id : '')
		}

		// 최소화 해제 시 해당 창을 최상단으로 활성화
		if (isCurrentlyMinimized) {
			const newZ = maxZIndex + 1
			setWindows(prev => prev.map(w =>
				w.id === id ? { ...w, zIndex: newZ, isMinimized: false } : w
			))
			setActiveWindowId(id)
			setMaxZIndex(newZ)
		}
	}

	// 모든 창 닫기 (확인 모달 후 실행)
	const closeAllWindows = () => {
		if (windows.length === 0) return;

		modalRef.current?.open({
			title: '모든 탭 닫기',
			content: '열려 있는 모든 탭을 닫으시겠습니까?',
			onConfirm: () => {
				setWindows([])
				setActiveWindowId('')
				setMaxZIndex(0)
				modalRef.current?.close();
			},
			cancelText: '취소',
			onCancel: () => {
				modalRef.current?.close();
			}
		})
	}

	// 사이드바 항목 id로 onClick 핸들러 실행
	const findSidebarItemById = (items: SidebarItem[], id: string): SidebarItem | undefined => {
		const stack: SidebarItem[] = [...items]
		while (stack.length) {
			const node = stack.pop()!
			if (node.id === id) return node
			if (node.items) stack.push(...node.items)
		}
		return undefined
	}

	const handleSidebarClick = (itemId: string) => {
		const item = findSidebarItemById(sidebarItems, itemId)
		if (item?.onClick) item.onClick()
		if (isMobile) {
			setIsMobileSidebarOpen(false)
		}
	}

	const handleTabClose = (id: string) => closeWindow(id)
	const handleTabMinimize = (id: string) => toggleMinimize(id)

	// 콘텐츠 타입에 맞는 페이지 컴포넌트 렌더링
	const renderWindowContent = (contentType: string) => {
		const Component = pageComponents[contentType]
		if (Component) return <Component />
		return (
			<div className="window-content-box">
				<h2>알 수 없는 페이지</h2>
				<p>준비되지 않은 콘텐츠입니다.</p>
			</div>
		)
	}

	// 현재 활성 탭의 contentId를 Context로 하위 컴포넌트에 전달
	const activePageContextValue = useMemo(() => {
		const activeWindow = windows.find((w) => w.id === activeWindowId && !w.isMinimized)
		return { activeContentId: activeWindow?.content ?? null }
	}, [windows, activeWindowId])

	// 화면에 표시할 단일 창 결정 (활성 창 → z-index 최상위 비최소화 창)
	const mountedWindow = useMemo(() => {
		const activeWindow = windows.find((w) => w.id === activeWindowId && !w.isMinimized)
		if (activeWindow) return activeWindow
		return windows.filter((w) => !w.isMinimized).sort((a, b) => b.zIndex - a.zIndex)[0] ?? null
	}, [windows, activeWindowId])

	// ── 렌더링 ────────────────────────────────────────────────
	return isAuthenticated ? (
		<ThemeContext.Provider value={{ theme, toggleTheme }}>
			<Modal ref={modalRef} />
			<div className="app-container app--split">
				<Navbar
					// logo={<><span style={{ fontSize: 'calc(1.5rem + 2pt)', marginRight: 0 }}>⚡</span>{cpName}</>}
					onLogout={handleLogout}
					showMenuButton={isMobile}
					onMenuButtonClick={() => setIsMobileSidebarOpen((prev) => !prev)}
				/>

				<div className={`content-layout ${isMobile ? 'mobile-layout' : ''}`}>
					{isMobile && isMobileSidebarOpen && (
						<div
							className="mobile-sidebar-backdrop"
							onClick={() => setIsMobileSidebarOpen(false)}
						/>
					)}
					{/* 사이드바 */}
					<div className={`sidebar-shell ${isMobile ? 'mobile' : ''} ${isMobileSidebarOpen ? 'open' : ''}`}>
						<SidebarTree
							items={sidebarItems}
							onItemClick={handleSidebarClick}
							collapsed={isMobile ? false : isSidebarCollapsed}
							onToggleCollapse={isMobile ? undefined : () => setIsSidebarCollapsed((prev) => !prev)}
						/>
					</div>

					{/* 메인 영역 */}
					<div className="main-area">
						<TabBar
							tabs={windows}
							activeTabId={activeWindowId}
							onTabClick={(id) => {
								// 탭 클릭 시 해당 창을 최상단으로 올림
								const newZ = maxZIndex + 1;
								setWindows(windows.map(w =>
									w.id === id ? { ...w, zIndex: newZ, isMinimized: false } : w
								));
								setActiveWindowId(id);
								setMaxZIndex(newZ);
							}}
							onTabClose={handleTabClose}
							onTabMinimize={handleTabMinimize}
							onCloseAll={closeAllWindows}
						/>
						<ActivePageContext.Provider value={activePageContextValue}>

							<div className="windows-container">
								{mountedWindow && (
									<div key={mountedWindow.id} className="active-page-shell">
										{renderWindowContent(mountedWindow.content)}
									</div>
								)}

								{/* footer */}
								<div className="app-footer">
									Copyright 2026 {sysName}. All rights reserved.
								</div>

							</div>
						</ActivePageContext.Provider>
					</div>

				</div>
			</div>

		</ThemeContext.Provider>
	) : <LoginPage onLoginSuccess={handleLoginSuccess} />;
}

export default App
