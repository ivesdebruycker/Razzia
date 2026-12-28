import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router"
import toast from "react-hot-toast"
import { useTranslation } from "react-i18next"
import { SESSION_ROLES } from "@razzia/common/constants"
import ManagerPassword from "@razzia/web/features/manager/components/ManagerPassword"
import {
  authConfigQuery,
  managerLogin,
} from "@razzia/web/features/manager/queries"
import { ApiError } from "@razzia/web/lib/api"
import { getRole, setToken } from "@razzia/web/lib/session"

const ManagerAuthPage = () => {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { data: authConfig } = useQuery(authConfigQuery())

  const { mutate, isPending } = useMutation({
    mutationFn: managerLogin,
    onSuccess: (session) => {
      // The cache may still hold the quizzes of another account.
      queryClient.clear()
      setToken(session.token)
      navigate({ to: "/manager/config" })
    },
    onError: (error) => {
      toast.error(
        t(error instanceof ApiError ? error.key : "errors:route.description"),
      )
    },
  })

  return (
    <ManagerPassword
      onSubmit={mutate}
      hasAccounts={authConfig?.hasAccounts}
      disabled={isPending}
    />
  )
}

export const Route = createFileRoute("/(auth)/manager/")({
  beforeLoad: () => {
    if (getRole() === SESSION_ROLES.MANAGER) {
      // oxlint-disable-next-line typescript/only-throw-error
      throw redirect({ to: "/manager/config" })
    }
  },
  component: ManagerAuthPage,
})
