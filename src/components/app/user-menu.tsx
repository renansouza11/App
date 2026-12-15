'use client'

import Link from 'next/link'
import { LogOut, Settings, Shield, Sparkles, User } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { signOutAction } from '@/lib/actions/auth'
import { initials } from '@/lib/utils'

interface UserMenuProps {
  name: string | null
  email: string | null
  avatarUrl: string | null
  planLabel: string
  isAdmin: boolean
}

export function UserMenu({ name, email, avatarUrl, planLabel, isAdmin }: UserMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="rounded-full outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2">
        <Avatar className="h-10 w-10 border border-border">
          {avatarUrl && <AvatarImage src={avatarUrl} alt="" />}
          <AvatarFallback>{initials(name)}</AvatarFallback>
        </Avatar>
        <span className="sr-only">Abrir menu da conta</span>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-60">
        <div className="px-3 py-2.5">
          <p className="truncate text-sm font-medium text-forest">{name || 'Minha conta'}</p>
          {email && <p className="truncate text-xs text-muted-foreground">{email}</p>}
          <p className="mt-2 inline-flex rounded-full bg-gold/15 px-2.5 py-0.5 text-[11px] font-medium text-gold-600">
            {planLabel}
          </p>
        </div>
        <DropdownMenuSeparator />

        <DropdownMenuItem asChild>
          <Link href="/app/perfil"><User /> Meu perfil</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/app/assinatura"><Sparkles /> Assinatura</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/app/perfil#preferencias"><Settings /> Preferências</Link>
        </DropdownMenuItem>

        {isAdmin && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Administração</DropdownMenuLabel>
            <DropdownMenuItem asChild>
              <Link href="/admin"><Shield /> Painel administrativo</Link>
            </DropdownMenuItem>
          </>
        )}

        <DropdownMenuSeparator />
        <form action={signOutAction}>
          <button type="submit" className="w-full">
            <DropdownMenuItem asChild>
              <span className="w-full cursor-pointer"><LogOut /> Sair</span>
            </DropdownMenuItem>
          </button>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
