import { type KeyboardEvent, useState } from "react"
import { useTranslation } from "react-i18next"
import type { ManagerCredentials } from "@razzia/web/features/manager/queries"
import Button from "@razzia/web/components/Button"
import Card from "@razzia/web/components/Card"
import Input from "@razzia/web/components/Input"

interface Props {
  onSubmit: (_credentials: ManagerCredentials) => void
  hasAccounts?: boolean
  disabled?: boolean
}

const ManagerPassword = ({ onSubmit, hasAccounts, disabled }: Props) => {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const { t } = useTranslation()

  const handleSubmit = () => {
    if (disabled) {
      return
    }

    onSubmit({ username: username.trim() || undefined, password })
  }

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Enter") {
      handleSubmit()
    }
  }

  return (
    <Card>
      {hasAccounts && (
        <Input
          className="mb-2"
          autoComplete="username"
          autoCapitalize="none"
          onChange={(e) => setUsername(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t("manager:usernamePlaceholder")}
        />
      )}
      <Input
        type="password"
        onChange={(e) => setPassword(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={t("manager:passwordPlaceholder")}
      />
      <Button className="mt-4" onClick={handleSubmit}>
        {t("common:submit")}
      </Button>
    </Card>
  )
}

export default ManagerPassword
