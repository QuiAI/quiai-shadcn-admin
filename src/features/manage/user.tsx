import { zodResolver } from '@hookform/resolvers/zod'
import { ChevronDown, ChevronRight, RotateCw, Search, X } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { cn } from '@/sdk'
import {
  createUserDraft,
  normalizeUserRoles,
  userDraftSchema,
  userFields,
  validateUserDraft,
  validateUserSearch,
  type UserDraft,
  type UserRow,
} from './logic'

type Filters = Parameters<typeof validateUserSearch>[0]
type Field = (typeof userFields)[number]
type Role = { roleName: string; roleCode: string }

const textFields = {
  userName: { search: 'user-search-userName', form: 'user-form-userName' },
  nickName: { search: 'user-search-nickName', form: 'user-form-nickName' },
  userPhone: { search: 'user-search-userPhone', form: 'user-form-userPhone' },
  userEmail: { search: 'user-search-userEmail', form: 'user-form-userEmail' },
}

export function userLabels(english: boolean) {
  return {
    index: english ? 'No.' : '序号',
    userName: english ? 'Username' : '用户名',
    userGender: english ? 'Gender' : '性别',
    nickName: english ? 'Nickname' : '昵称',
    userPhone: english ? 'Phone' : '手机号',
    userEmail: english ? 'Email' : '邮箱',
    status: english ? 'Status' : '用户状态',
    userRoles: english ? 'Roles' : '用户角色',
    operate: english ? 'Actions' : '操作',
  }
}

export function userOptions(english: boolean) {
  return {
    userGender: [
      { value: '1', label: english ? 'Male' : '男' },
      { value: '2', label: english ? 'Female' : '女' },
    ],
    status: [
      { value: '1', label: english ? 'Enabled' : '启用' },
      { value: '2', label: english ? 'Disabled' : '禁用' },
    ],
  }
}

function placeholder(key: Field | 'userRoles', english: boolean) {
  const select = key === 'userGender' || key === 'status' || key === 'userRoles'
  const label = userLabels(english)[key]
  if (english) return (select ? 'Select ' : 'Enter ') + label.toLowerCase()
  return (select ? '请选择' : '请输入') + label
}

function FieldError({
  field,
  message,
  english,
  id,
}: {
  field: keyof UserDraft
  message?: string
  english: boolean
  id: string
}) {
  if (!message) return null
  const error =
    field === 'userPhone'
      ? 'Enter a valid mobile number'
      : field === 'userEmail'
        ? 'Enter a valid email address'
        : placeholder(field, true)
  return (
    <p id={id} role="alert" className="mt-1 text-xs text-destructive">
      {english ? error : message}
    </p>
  )
}

export function UserSearch({
  english,
  onSearch,
}: {
  english: boolean
  onSearch: (filters: Filters) => void
}) {
  const [filters, setFilters] = useState<Filters>({})
  const [submitted, setSubmitted] = useState(false)
  const errors = submitted ? validateUserSearch(filters) : {}
  const labels = userLabels(english)
  const options = userOptions(english)
  return (
    <Card data-testid="user-search-panel" className="shrink-0 gap-0 border-0 px-4 py-0">
      <Collapsible>
        <CollapsibleTrigger asChild>
          <Button
            data-testid="user-search-toggle"
            variant="ghost"
            className="group h-[46px] w-full justify-start rounded-none px-0! hover:bg-transparent"
          >
            <ChevronRight className="transition-transform group-data-[state=open]:rotate-90" />
            {english ? 'Search' : '搜索'}
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <form
            data-testid="user-search-form"
            noValidate
            className="grid gap-y-4 pt-1 pb-5 sm:grid-cols-2 xl:grid-cols-4"
            onSubmit={(event) => {
              event.preventDefault()
              setSubmitted(true)
              if (!Object.keys(validateUserSearch(filters)).length) onSearch(filters)
            }}
          >
            {userFields.map((key) => {
              const id = 'search-' + key
              const value = filters[key] ?? ''
              const error = key === 'userPhone' || key === 'userEmail' ? errors[key] : undefined
              const change = (next: string | null) =>
                setFilters((prev) => ({ ...prev, [key]: next }))
              return (
                <div className="grid grid-cols-[80px_minmax(0,1fr)] sm:pr-6" key={key}>
                  <Label htmlFor={id} className="h-[34px] justify-end pr-3 font-normal">
                    {labels[key]}
                  </Label>
                  <div className="relative min-w-0">
                    {key === 'userGender' || key === 'status' ? (
                      <>
                        <Select value={value} onValueChange={change}>
                          <SelectTrigger
                            id={id}
                            data-testid={
                              key === 'status' ? 'user-search-status' : 'user-search-userGender'
                            }
                            className={cn('w-full data-[size=default]:h-[34px]', value && 'pr-9')}
                          >
                            <SelectValue placeholder={placeholder(key, english)} />
                          </SelectTrigger>
                          <SelectContent className="soybean-ui border-border" position="popper">
                            {options[key].map((option) => (
                              <SelectItem key={option.value} value={option.value}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {value && (
                          <Button
                            type="button"
                            size="icon-xs"
                            variant="ghost"
                            className="absolute top-1.5 right-1"
                            aria-label={(english ? 'Clear ' : '清空') + labels[key]}
                            onClick={() => change(null)}
                          >
                            <X />
                          </Button>
                        )}
                      </>
                    ) : (
                      <Input
                        id={id}
                        data-testid={textFields[key].search}
                        placeholder={placeholder(key, english)}
                        className="h-[34px] text-sm"
                        value={value}
                        onChange={(event) => change(event.target.value)}
                        aria-invalid={!!error}
                        aria-describedby={error ? id + '-error' : undefined}
                      />
                    )}
                    <FieldError field={key} english={english} message={error} id={id + '-error'} />
                  </div>
                </div>
              )
            })}
            <div className="flex justify-end gap-3 sm:col-span-2 sm:pr-6">
              <Button
                type="button"
                data-testid="user-search-reset"
                variant="outline"
                className="h-[34px] border-input"
                onClick={() => {
                  setFilters({})
                  setSubmitted(false)
                }}
              >
                <RotateCw />
                {english ? 'Reset' : '重置'}
              </Button>
              <Button
                type="submit"
                data-testid="user-search-submit"
                variant="outline"
                className="h-[34px] border-primary text-primary dark:border-primary"
              >
                <Search />
                {english ? 'Search' : '搜索'}
              </Button>
            </div>
          </form>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  )
}

function RolePicker({
  roles,
  value,
  change,
  english,
  disabled,
}: {
  roles: Role[]
  value: string[]
  change: (roles: string[]) => void
  english: boolean
  disabled: boolean
}) {
  const [open, setOpen] = useState(false)
  const options = [...roles]
  for (const code of value) {
    if (!roles.some((role) => role.roleCode === code)) {
      options.push({
        roleCode: code,
        roleName: english ? `Unlisted role (${code})` : `未列出的角色（${code}）`,
      })
    }
  }
  return (
    <DropdownMenu open={open && !disabled} onOpenChange={setOpen} modal={false}>
      <DropdownMenuTrigger asChild disabled={disabled}>
        <Button
          type="button"
          id="form-userRoles"
          data-testid="user-form-userRoles"
          variant="outline"
          className="h-auto min-h-[34px] w-full justify-between border-input px-3 py-1 font-normal"
        >
          <span className="flex min-w-0 flex-wrap gap-1">
            {!value.length && (
              <span className="text-muted-foreground">{placeholder('userRoles', english)}</span>
            )}
            {value.map((code) => (
              <Badge
                key={code}
                variant="secondary"
                data-testid="user-role-tag"
                data-value={code}
                className="h-auto max-w-full min-w-0 rounded-sm wrap-anywhere whitespace-normal"
              >
                {options.find((role) => role.roleCode === code)?.roleName}
              </Badge>
            ))}
          </span>
          <ChevronDown className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="soybean-ui w-(--radix-dropdown-menu-trigger-width) border-border"
      >
        {options.map(({ roleCode, roleName }) => (
          <DropdownMenuCheckboxItem
            key={roleCode}
            data-testid="user-role-option"
            data-value={roleCode}
            className="min-w-0 wrap-anywhere whitespace-normal"
            disabled={disabled}
            checked={value.includes(roleCode)}
            onSelect={(event) => event.preventDefault()}
            onCheckedChange={(checked) =>
              change(checked ? [...value, roleCode] : value.filter((code) => code !== roleCode))
            }
          >
            {roleName}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const formSchema = userDraftSchema.superRefine((draft, context) => {
  for (const [field, message] of Object.entries(validateUserDraft(draft))) {
    context.addIssue({ code: 'custom', path: [field], message })
  }
})

export function UserDrawer({
  row,
  roles,
  english,
  saving,
  onClose,
  onCloseAutoFocus,
  onSave,
}: {
  row?: UserRow
  roles: Role[]
  english: boolean
  saving: boolean
  onClose: () => void
  onCloseAutoFocus: (event: Event) => void
  onSave: (draft: UserDraft) => void
}) {
  const labels = userLabels(english)
  const options = userOptions(english)
  const [draft] = useState(() => {
    const copy = createUserDraft(row)
    copy.userRoles = normalizeUserRoles(copy.userRoles, roles)
    return copy
  })
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<UserDraft>({
    resolver: zodResolver(formSchema),
    defaultValues: draft,
  })
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose()
      }}
    >
      <SheetContent
        data-testid="user-drawer"
        onCloseAutoFocus={onCloseAutoFocus}
        aria-describedby={undefined}
        className="soybean-ui w-[360px] max-w-full gap-0 border-border text-foreground sm:max-w-[360px]"
      >
        <SheetHeader className="border-b border-border px-6">
          <SheetTitle data-testid="user-drawer-title" className="text-lg font-medium">
            {row ? (english ? 'Edit user' : '编辑用户') : english ? 'Add user' : '新增用户'}
          </SheetTitle>
        </SheetHeader>
        <form
          data-testid="user-form"
          className="flex min-h-0 flex-1 flex-col"
          noValidate
          onSubmit={handleSubmit(onSave)}
        >
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-sm">
            {[...userFields, 'userRoles' as const].map((key) => {
              const id = 'form-' + key
              const error = errors[key]?.message
              const required = key === 'userName' || key === 'status'
              const radio = key === 'status' || key === 'userGender'
              return (
                <div key={key}>
                  <Label
                    id={id + '-label'}
                    htmlFor={radio ? undefined : id}
                    className="mb-2 gap-1 font-normal"
                  >
                    {labels[key]}
                    {required && (
                      <span aria-hidden="true" className="text-destructive">
                        *
                      </span>
                    )}
                  </Label>
                  {radio ? (
                    <Controller
                      name={key}
                      control={control}
                      render={({ field }) => (
                        <div
                          role="radiogroup"
                          aria-labelledby={id + '-label'}
                          aria-required={required}
                          aria-invalid={!!error}
                          aria-describedby={error ? id + '-error' : undefined}
                          data-testid={
                            key === 'status' ? 'user-form-status' : 'user-form-userGender'
                          }
                          className="flex h-[34px] items-center gap-5"
                        >
                          {options[key].map(({ value, label }, index) => (
                            <Label key={value} className="cursor-pointer font-normal">
                              <input
                                type="radio"
                                disabled={saving}
                                className="size-4 accent-primary focus-visible:ring-2 focus-visible:ring-ring"
                                name={field.name}
                                value={value}
                                ref={index === 0 ? field.ref : undefined}
                                checked={field.value === value}
                                onChange={() => field.onChange(value)}
                                onBlur={field.onBlur}
                              />
                              {label}
                            </Label>
                          ))}
                        </div>
                      )}
                    />
                  ) : key === 'userRoles' ? (
                    <Controller
                      name={key}
                      control={control}
                      render={({ field }) => (
                        <RolePicker
                          roles={roles}
                          disabled={saving}
                          value={field.value}
                          change={field.onChange}
                          english={english}
                        />
                      )}
                    />
                  ) : (
                    <Input
                      {...register(key)}
                      disabled={saving}
                      id={id}
                      data-testid={textFields[key].form}
                      aria-required={required}
                      aria-invalid={!!error}
                      aria-describedby={error ? id + '-error' : undefined}
                      placeholder={placeholder(key, english)}
                      className="h-[34px] text-sm"
                    />
                  )}
                  <FieldError id={id + '-error'} field={key} message={error} english={english} />
                </div>
              )
            })}
          </div>
          <SheetFooter className="shrink-0 flex-row justify-end gap-4 border-t border-border px-6 py-3">
            <Button
              type="button"
              data-testid="user-form-cancel"
              variant="outline"
              className="border-input"
              disabled={saving}
              onClick={onClose}
            >
              {english ? 'Cancel' : '取消'}
            </Button>
            <Button type="submit" data-testid="user-form-submit" disabled={saving}>
              {english ? 'Confirm' : '确认'}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}
