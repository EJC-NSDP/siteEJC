'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  CalendarClock,
  Check,
  ClipboardList,
  Loader2,
  Lock,
  LockOpen,
  Plus,
} from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { api } from '@/lib/axios'

import { RichTextEditor } from '../da/RichTextEditor'

import { CeiaGestaoSkeleton } from './CeiaGestaoSkeleton'

interface Ceia {
  id: string
  ano: number
  mensagemInicial: string | null
  dataCeia: string | null
  aberto: boolean
}

interface CeiaResponse {
  ceia: Ceia | null
  mensagemAnterior: string | null
}

export default function CeiaBPPage() {
  const queryClient = useQueryClient()

  const [mensagem, setMensagem] = useState('')
  const [mensagemSalva, setMensagemSalva] = useState('')
  const [dataInput, setDataInput] = useState('')
  const [dataSalva, setDataSalva] = useState('')

  const { data, isLoading } = useQuery<CeiaResponse>({
    queryKey: ['ceia'],
    queryFn: async () => (await api.get('/ceia')).data,
  })

  useEffect(() => {
    if (data) {
      const texto = data.ceia?.mensagemInicial ?? data.mensagemAnterior ?? ''
      setMensagem(texto)
      setMensagemSalva(data.ceia?.mensagemInicial ?? '')
      const dataStr = data.ceia?.dataCeia
        ? new Date(data.ceia.dataCeia).toISOString().slice(0, 10)
        : ''
      setDataInput(dataStr)
      setDataSalva(dataStr)
    }
  }, [data])

  const ceia = data?.ceia
  const mensagemAlterada = mensagem !== mensagemSalva
  const dataAlterada = dataInput !== dataSalva

  const criarCeia = useMutation({
    mutationFn: () => api.post('/ceia'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ceia'] })
      toast.success('Ceia criada com sucesso!')
    },
    onError: (err: unknown) =>
      toast.error(
        (err as { response?: { data?: { error?: string } } })?.response?.data
          ?.error ?? 'Erro ao criar a Ceia.',
      ),
  })

  const toggleStatus = useMutation({
    mutationFn: (aberto: boolean) =>
      api.patch('/ceia/status', { idCeia: ceia!.id, aberto }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ceia'] }),
    onError: (err: unknown) =>
      toast.error(
        (err as { response?: { data?: { error?: string } } })?.response?.data
          ?.error ?? 'Erro ao alterar o status da Ceia.',
      ),
  })

  const salvarMensagem = useMutation({
    mutationFn: () =>
      api.patch('/ceia/mensagem', {
        idCeia: ceia!.id,
        mensagemInicial: mensagem,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ceia'] })
      setMensagemSalva(mensagem)
      toast.success('Mensagem salva.')
    },
    onError: () => toast.error('Erro ao salvar a mensagem.'),
  })

  const salvarData = useMutation({
    mutationFn: () =>
      api.patch('/ceia/data', {
        idCeia: ceia!.id,
        dataCeia: dataInput || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ceia'] })
      setDataSalva(dataInput)
      toast.success('Data salva.')
    },
    onError: () => toast.error('Erro ao salvar a data.'),
  })

  const dataFormatada = ceia?.dataCeia
    ? new Date(ceia.dataCeia).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : null

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-tertiary text-2xl font-bold">
            {ceia && dataFormatada
              ? `Ceia ${ceia.ano} · ${dataFormatada}`
              : 'Ceia de Fim de Ano'}
          </h1>
          <span className="text-sm text-zinc-500">
            Configure as informações e controle a abertura do formulário
          </span>
        </div>
        <Link href="/admin/ceia" className="w-full sm:w-auto">
          <Button className="w-full sm:w-auto">
            <ClipboardList className="mr-1.5 h-4 w-4" />
            Formulário do encontreiro
          </Button>
        </Link>
      </div>

      {isLoading && <CeiaGestaoSkeleton />}

      {!isLoading && !ceia && (
        <div className="pt-2">
          <Button
            onClick={() => criarCeia.mutate()}
            disabled={criarCeia.isPending}
          >
            {criarCeia.isPending ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <Plus className="mr-2 size-4" />
            )}
            Criar Ceia {new Date().getFullYear()}
          </Button>
        </div>
      )}

      {!isLoading && ceia && (
        <div className="space-y-6">
          {/* Status */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Status do formulário</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-4">
              <Switch
                checked={ceia.aberto}
                onCheckedChange={(v) => toggleStatus.mutate(v)}
                disabled={toggleStatus.isPending}
              />
              <Badge
                className={
                  ceia.aberto
                    ? 'border-primary/30 bg-primary/10 text-primary hover:bg-primary/15'
                    : 'border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100'
                }
              >
                {ceia.aberto ? (
                  <span className="flex items-center gap-1.5">
                    <LockOpen className="size-3" /> Aberto
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5">
                    <Lock className="size-3" /> Fechado
                  </span>
                )}
              </Badge>
              {!ceia.aberto && (
                <p className="text-xs text-zinc-400">
                  Precisa de data, mensagem e pelo menos 1 item para abrir.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Data */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Data da Ceia</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2">
                <CalendarClock className="size-4 shrink-0 text-zinc-400" />
                <Input
                  type="date"
                  value={dataInput}
                  onChange={(e) => setDataInput(e.target.value)}
                  className="w-48"
                />
              </div>
              {dataAlterada && (
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    onClick={() => salvarData.mutate()}
                    disabled={salvarData.isPending}
                  >
                    {salvarData.isPending ? (
                      <Loader2 className="mr-1 size-4 animate-spin" />
                    ) : (
                      <Check className="mr-1 size-4" />
                    )}
                    Salvar data
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Mensagem inicial */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Mensagem inicial</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <RichTextEditor
                value={mensagem}
                onChange={setMensagem}
                placeholder="Escreva a mensagem de boas-vindas para a Ceia..."
              />
              {mensagemAlterada && (
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    onClick={() => salvarMensagem.mutate()}
                    disabled={salvarMensagem.isPending}
                  >
                    {salvarMensagem.isPending ? (
                      <Loader2 className="mr-1 size-4 animate-spin" />
                    ) : (
                      <Check className="mr-1 size-4" />
                    )}
                    Salvar mensagem
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
