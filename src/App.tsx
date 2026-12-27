import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { AboutPage } from './components/AboutPage.tsx';
import { AnalyticsView } from './components/AnalyticsView.tsx';
import { ContactPage } from './components/ContactPage.tsx';
import { DriveView } from './components/DriveView.tsx';
import { HomePage } from './components/HomePage.tsx';
import { InteractiveSvgShapes } from './components/InteractiveSvgShapes.tsx';
import { LoginScreen } from './components/LoginScreen.tsx';
import {
  ConfirmDeleteModal,
  EditMetadataModal,
  MoveAssetModal,
  PreviewAssetModal,
  ProjectFormModal,
  ReplaceAssetModal,
  UploadAssetModal,
} from './components/Modals.tsx';
import { ProgressBarLoader } from './components/ProgressBarLoader.tsx';
import { ProjectsView } from './components/ProjectsView.tsx';
import { PublicNavbar } from './components/PublicNavbar.tsx';
import { SearchView } from './components/SearchView.tsx';
import { Sidebar } from './components/Sidebar.tsx';
import { ToastHost } from './components/ToastHost.tsx';
import { TopBar } from './components/TopBar.tsx';
import { setUnauthorizedHandler } from './services/api.ts';
import { fetchProjectAssets, resetAssetsState } from './store/assetsSlice.ts';
import { checkAuthStatus, forceLogout, logoutAdmin } from './store/authSlice.ts';
import { useAppDispatch, useAppSelector } from './store/hooks.ts';
import {
  fetchCloudConfig,
  fetchProjects,
  fetchStats,
  resetProjectsState,
} from './store/projectsSlice.ts';
import { setPublicPage } from './store/uiSlice.ts';
import type { AssetMetadata, ProjectSummary } from './types/cloud.ts';

export default function App() {
  const dispatch = useAppDispatch();
  const { statusLoading, authenticated } = useAppSelector((state) => state.auth);
  const { publicPage, activeSection, themeColor, themeMode } = useAppSelector((state) => state.ui);
  const { selectedProjectId, loading: projectsLoading, statsLoading } = useAppSelector(
    (state) => state.projects
  );
  const { filterType, loading: assetsLoading } = useAppSelector((state) => state.assets);

  // Lets authenticated user jump back to inspect Home/About/Contact and return to Dashboard
  const [showDashboard, setShowDashboard] = useState(false);

  // Modal states
  const [projectModal, setProjectModal] = useState<{
    open: boolean;
    mode: 'create' | 'rename';
    project?: ProjectSummary | null;
  }>({ open: false, mode: 'create', project: null });

  const [uploadModal, setUploadModal] = useState<{
    open: boolean;
    initialFile?: File | null;
  }>({ open: false, initialFile: null });

  const [previewTarget, setPreviewTarget] = useState<AssetMetadata | null>(null);
  const [editTarget, setEditTarget] = useState<AssetMetadata | null>(null);
  const [replaceTarget, setReplaceTarget] = useState<AssetMetadata | null>(null);
  const [moveTarget, setMoveTarget] = useState<AssetMetadata | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: 'project'; project: ProjectSummary }
    | { kind: 'asset'; asset: AssetMetadata }
    | null
  >(null);

  // Apply DaisyUI theme (6 colors x light/dark) + Tailwind v4 `.dark` class together
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', `${themeColor}-${themeMode}`);
    root.classList.toggle('dark', themeMode === 'dark');
  }, [themeColor, themeMode]);

  // Verify auth status on initial mount
  useEffect(() => {
    setUnauthorizedHandler(() => {
      dispatch(forceLogout());
      dispatch(resetProjectsState());
      dispatch(resetAssetsState());
      setShowDashboard(false);
      dispatch(setPublicPage('login'));
    });
    dispatch(checkAuthStatus());
    return () => setUnauthorizedHandler(null);
  }, [dispatch]);

  // Automatically enter the dashboard right after signing in
  useEffect(() => {
    if (!authenticated) {
      setShowDashboard(false);
      dispatch(resetProjectsState());
      dispatch(resetAssetsState());
      return;
    }
    setShowDashboard(true);
    dispatch(fetchCloudConfig());
    dispatch(fetchProjects());
    dispatch(fetchStats());
  }, [authenticated, dispatch]);

  // Load selected project asset metadata
  useEffect(() => {
    if (!authenticated || !selectedProjectId) return;
    dispatch(fetchProjectAssets({ projectId: selectedProjectId, fileType: filterType }));
  }, [authenticated, selectedProjectId, filterType, dispatch]);

  const handleRefreshAll = useCallback(() => {
    if (!authenticated) return;
    dispatch(fetchProjects());
    dispatch(fetchStats());
    if (selectedProjectId) {
      dispatch(fetchProjectAssets({ projectId: selectedProjectId, fileType: filterType }));
    }
  }, [authenticated, dispatch, selectedProjectId, filterType]);

  const openNewProject = () => setProjectModal({ open: true, mode: 'create', project: null });
  const openRenameProject = (project: ProjectSummary) =>
    setProjectModal({ open: true, mode: 'rename', project });
  const openUpload = (droppedFile?: File) =>
    setUploadModal({ open: true, initialFile: droppedFile ?? null });

  const isRefreshing = projectsLoading || statsLoading || assetsLoading;
  const inDashboard = authenticated && showDashboard;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen w-full app-wallpaper relative overflow-x-hidden">
        {statusLoading ? (
          <div className="min-h-screen w-full flex flex-col items-center justify-center px-6">
            <InteractiveSvgShapes />
            <div className="relative z-10 w-full max-w-xs space-y-3 text-center">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Personal Cloud DataStore
              </p>
              <ProgressBarLoader label="Checking session..." />
            </div>
          </div>
        ) : !inDashboard ? (
          <>
            <InteractiveSvgShapes />
            <PublicNavbar onEnterDashboard={() => setShowDashboard(true)} />
            <main className="relative z-10">
              <AnimatePresence mode="wait">
                {publicPage === 'home' && <HomePage key="home" />}
                {publicPage === 'about' && <AboutPage key="about" />}
                {publicPage === 'contact' && <ContactPage key="contact" />}
                {publicPage === 'login' && <LoginScreen key="login" />}
              </AnimatePresence>
            </main>
          </>
        ) : (
          <div className="h-screen w-full flex p-3 lg:p-4 gap-3 lg:gap-4 overflow-hidden">
            <Sidebar
              onOpenNewProject={openNewProject}
              onOpenUpload={() => openUpload()}
              onLogout={async () => {
                await dispatch(logoutAdmin());
                setShowDashboard(false);
                dispatch(setPublicPage('home'));
              }}
            />

            <div className="flex-1 flex flex-col min-w-0 h-full gap-3 lg:gap-4 overflow-hidden">
              <TopBar onRefresh={handleRefreshAll} refreshing={isRefreshing} />

              <main className="flex-1 overflow-y-auto glass-panel p-5 lg:p-7">
                <AnimatePresence mode="wait">
                  {activeSection === 'drive' && (
                    <motion.div key="drive">
                      <DriveView
                        onOpenNewProject={openNewProject}
                        onOpenUpload={openUpload}
                        onPreview={setPreviewTarget}
                        onEdit={setEditTarget}
                        onReplace={setReplaceTarget}
                        onMove={setMoveTarget}
                        onDelete={(asset) => setDeleteTarget({ kind: 'asset', asset })}
                      />
                    </motion.div>
                  )}

                  {activeSection === 'projects' && (
                    <motion.div key="projects">
                      <ProjectsView
                        onOpenNewProject={openNewProject}
                        onRenameProject={openRenameProject}
                        onDeleteProject={(project) => setDeleteTarget({ kind: 'project', project })}
                      />
                    </motion.div>
                  )}

                  {activeSection === 'analytics' && (
                    <motion.div key="analytics">
                      <AnalyticsView onOpenNewProject={openNewProject} />
                    </motion.div>
                  )}

                  {activeSection === 'search' && (
                    <motion.div key="search">
                      <SearchView
                        onPreview={setPreviewTarget}
                        onEdit={setEditTarget}
                        onMove={setMoveTarget}
                        onDelete={(asset) => setDeleteTarget({ kind: 'asset', asset })}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </main>
            </div>

            {/* Dialogs */}
            <ProjectFormModal
              open={projectModal.open}
              mode={projectModal.mode}
              project={projectModal.project}
              onClose={() => setProjectModal((prev) => ({ ...prev, open: false }))}
            />
            <UploadAssetModal
              open={uploadModal.open}
              initialFile={uploadModal.initialFile}
              onClose={() => setUploadModal({ open: false, initialFile: null })}
            />
            <PreviewAssetModal
              asset={previewTarget}
              onClose={() => setPreviewTarget(null)}
              onEdit={setEditTarget}
              onReplace={setReplaceTarget}
              onMove={setMoveTarget}
              onDelete={(asset) => setDeleteTarget({ kind: 'asset', asset })}
            />
            <EditMetadataModal asset={editTarget} onClose={() => setEditTarget(null)} />
            <ReplaceAssetModal asset={replaceTarget} onClose={() => setReplaceTarget(null)} />
            <MoveAssetModal asset={moveTarget} onClose={() => setMoveTarget(null)} />
            <ConfirmDeleteModal target={deleteTarget} onClose={() => setDeleteTarget(null)} />
          </div>
        )}

        <ToastHost />
      </div>
    </MotionConfig>
  );
}
