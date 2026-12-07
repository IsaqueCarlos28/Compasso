import { Navigate, createBrowserRouter, type RouteObject } from 'react-router-dom'
import { RequireAnonymous } from './guards/RequireAnonymous'
import { RequireAuth } from './guards/RequireAuth'
import { RequireLegalAcceptance } from './guards/RequireLegalAcceptance'
import { AppLayout } from './layouts/AppLayout'
import { AuthLayout } from './layouts/AuthLayout'
import { PublicLayout } from './layouts/PublicLayout'
import { AgendaPage } from '../features/agenda'
import { ModalidadesPage } from '../pages/app/ModalidadesPage'
import { IndicadoresPage } from '../pages/indicadores/IndicadoresPage'
import { AlunoCreatePage, AlunoDetailPage, AlunosPage } from '../features/alunos'
import { FinanceiroPage } from '../features/financeiro'
import { AccountPage } from '../pages/account/AccountPage'
import { AppHomePage } from '../pages/app/AppHomePage'
import { LoginPage } from '../pages/auth/LoginPage'
import { PasswordRecoveryPage } from '../pages/auth/PasswordRecoveryPage'
import { RegisterPage } from '../pages/auth/RegisterPage'
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage'
import { VerifyEmailPage } from '../pages/auth/VerifyEmailPage'
import { LegalAcceptancePage } from '../pages/legal/LegalAcceptancePage'
import { PrivacyPolicyPage } from '../pages/legal/PrivacyPolicyPage'
import { TermsPage } from '../pages/legal/TermsPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { ProfilePage } from '../pages/professor/ProfilePage'
import { PublicEditorPage } from '../pages/public-page/PublicEditorPage'
import { PublicPreviewPage } from '../pages/public-page/PublicPreviewPage'
import { PublicPageBySlug } from '../pages/public-page/PublicPageBySlug'

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <Navigate to="/login" replace />,
  },
  {
    element: <RequireAnonymous />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: '/login', element: <LoginPage /> },
          { path: '/cadastro', element: <RegisterPage /> },
          { path: '/verificar-email', element: <VerifyEmailPage /> },
          { path: '/recuperar-senha', element: <PasswordRecoveryPage /> },
          { path: '/redefinir-senha', element: <ResetPasswordPage /> },
        ],
      },
    ],
  },
  {
    path: '/p/:slug',
    element: <PublicPageBySlug />,
  },
  {
    element: <PublicLayout />,
    children: [
      { path: '/termos', element: <TermsPage /> },
      { path: '/politica-privacidade', element: <PrivacyPolicyPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      {
        path: '/app',
        element: <AppLayout />,
        children: [
          {
            element: <RequireLegalAcceptance />,
            children: [
              { index: true, element: <AppHomePage /> },
              { path: 'agenda', element: <AgendaPage /> },
              { path: 'aulas/modalidades', element: <ModalidadesPage /> },
              { path: 'aulas', element: <Navigate to="/app/agenda" replace /> },
              { path: 'alunos', element: <AlunosPage /> },
              { path: 'alunos/novo', element: <AlunoCreatePage /> },
              { path: 'alunos/:alunoId', element: <AlunoDetailPage /> },
              { path: 'financeiro', element: <FinanceiroPage /> },
              { path: 'indicadores', element: <IndicadoresPage /> },
              { path: 'meus-dados', element: <ProfilePage /> },
              { path: 'perfil', element: <Navigate to="/app/meus-dados" replace /> },
              { path: 'pagina-publica', element: <PublicEditorPage /> },
              { path: 'pagina-publica/previa', element: <PublicPreviewPage /> },
            ],
          },
          { path: 'aceite-legal', element: <LegalAcceptancePage /> },
          { path: 'conta', element: <AccountPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
      {
        path: '/agenda',
        element: <Navigate to="/app/agenda" replace />,
      },
    ],
  },
]

export const router = createBrowserRouter(routes)
