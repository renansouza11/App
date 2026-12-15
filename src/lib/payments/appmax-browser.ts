/**
 * Ponte com o Appmax JS, o script que roda NO NAVEGADOR.
 *
 * Duas coisas só acontecem aqui, e nenhuma delas pode acontecer no servidor:
 *
 *  1. TOKENIZAÇÃO DO CARTÃO. O número, a validade e o CVV vão do navegador
 *     direto para a Appmax; o SELAH recebe de volta só um token. É o que mantém
 *     dado de cartão fora dos nossos servidores e fora do escopo PCI-DSS.
 *
 *  2. COLETA DE IP. A documentação é explícita: "a coleta de IP via Appmax JS é
 *     obrigatória para todas as integrações — inclusive se sua arquitetura
 *     estiver em escopo PCI-DSS" e "não existe alternativa via API só para esta
 *     etapa". Mandar o IP que o nosso servidor observa não é documentado.
 *
 * ---------------------------------------------------------------------------
 * PONTO DE AJUSTE — confirmar no sandbox
 * ---------------------------------------------------------------------------
 * A documentação diz QUAIS são os requisitos (o arquivo do script, o externalId,
 * os nomes exatos dos campos, o retorno `{ token }` em onTokenize), mas não
 * publica a assinatura exata do objeto global. `resolveAppmax` abaixo é o único
 * lugar que depende disso: ele aceita as formas plausíveis e, se nenhuma servir,
 * lança um erro que DIZ o que encontrou, em vez de falhar em silêncio.
 *
 * Ao rodar o primeiro teste no sandbox, se aparecer esse erro, ajuste só
 * `resolveAppmax`. Nada mais no projeto depende do formato do global.
 */

const SCRIPT_ID = 'appmax-js'

function scriptSrc() {
  const host =
    process.env.NEXT_PUBLIC_APPMAX_ENV === 'production'
      ? 'https://scripts.appmax.com.br'
      : 'https://scripts.sandboxappmax.com.br'
  return `${host}/appmax.min.js`
}

export function appmaxExternalId(): string | null {
  return process.env.NEXT_PUBLIC_APPMAX_EXTERNAL_ID ?? null
}

export class AppmaxBrowserError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AppmaxBrowserError'
  }
}

let loader: Promise<void> | null = null

/** Carrega o script uma vez por página. Chamadas concorrentes esperam a mesma. */
export function loadAppmaxJs(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new AppmaxBrowserError('O Appmax JS só carrega no navegador.'))
  }
  if (loader) return loader

  loader = new Promise<void>((resolve, reject) => {
    const existing = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null
    if (existing) {
      if (existing.dataset.loaded === 'true') return resolve()
      existing.addEventListener('load', () => resolve())
      existing.addEventListener('error', () =>
        reject(new AppmaxBrowserError('Falha ao carregar o Appmax JS.')),
      )
      return
    }

    const script = document.createElement('script')
    script.id = SCRIPT_ID
    script.src = scriptSrc()
    script.async = true
    script.addEventListener('load', () => {
      script.dataset.loaded = 'true'
      resolve()
    })
    script.addEventListener('error', () => {
      loader = null
      reject(
        new AppmaxBrowserError(
          'Não foi possível carregar o script de pagamento. Verifique a conexão e tente de novo.',
        ),
      )
    })
    document.head.appendChild(script)
  })

  return loader
}

interface AppmaxLike {
  tokenize?: (options: unknown) => unknown
  tokenizeCard?: (options: unknown) => unknown
  getIp?: () => unknown
  ip?: unknown
}

/**
 * Encontra a instância do Appmax JS no `window`.
 *
 * Aceita tanto um objeto pronto quanto um construtor que recebe o externalId,
 * porque a documentação não fixa qual dos dois é. Se não achar nenhum método de
 * tokenização, lança um erro que descreve o que havia no global — é a mensagem
 * que vai dizer, no primeiro teste em sandbox, exatamente o que ajustar.
 */
function resolveAppmax(): AppmaxLike {
  const globalScope = window as unknown as Record<string, unknown>
  const candidate = globalScope.Appmax ?? globalScope.appmax ?? globalScope.AppmaxJS

  if (!candidate) {
    throw new AppmaxBrowserError(
      'O Appmax JS carregou mas não expôs um objeto conhecido no window (Appmax / appmax / AppmaxJS).',
    )
  }

  const externalId = appmaxExternalId()
  if (!externalId) {
    throw new AppmaxBrowserError('NEXT_PUBLIC_APPMAX_EXTERNAL_ID não está configurado.')
  }

  let instance = candidate as AppmaxLike
  if (typeof candidate === 'function') {
    const Ctor = candidate as new (options: { externalId: string }) => AppmaxLike
    instance = new Ctor({ externalId })
  }

  if (typeof instance.tokenize !== 'function' && typeof instance.tokenizeCard !== 'function') {
    const keys = Object.keys(instance as object).join(', ') || '(sem chaves próprias)'
    throw new AppmaxBrowserError(
      `O Appmax JS não expôs tokenize()/tokenizeCard(). Chaves disponíveis: ${keys}. ` +
        'Ajuste resolveAppmax em src/lib/payments/appmax-browser.ts.',
    )
  }

  return instance
}

export interface TokenizedCard {
  token: string
  ip: string
}

/**
 * Tokeniza o cartão a partir do formulário e devolve token + IP.
 *
 * O formulário precisa conter inputs com EXATAMENTE estes `name`, que a
 * documentação define e o script procura por conta própria:
 *   card-number, card-holder-name, exp-month, exp-year, cvv
 */
export async function tokenizeCard(form: HTMLFormElement): Promise<TokenizedCard> {
  await loadAppmaxJs()
  const appmax = resolveAppmax()

  const token = await new Promise<string>((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      reject(new AppmaxBrowserError('A validação do cartão demorou demais. Tente novamente.'))
    }, 30_000)

    const onTokenize = (result: unknown) => {
      window.clearTimeout(timeout)
      const value = (result as { token?: unknown } | null)?.token
      if (typeof value === 'string' && value) resolve(value)
      else reject(new AppmaxBrowserError('O provedor não devolveu o token do cartão.'))
    }

    const onError = (problem: unknown) => {
      window.clearTimeout(timeout)
      const message =
        (problem as { message?: string } | null)?.message ??
        'Não foi possível validar os dados do cartão. Confira e tente de novo.'
      reject(new AppmaxBrowserError(message))
    }

    const options = { form, onTokenize, onError, onFailure: onError }

    try {
      const call = appmax.tokenize ?? appmax.tokenizeCard
      const returned = call?.call(appmax, options)
      /*
       * Algumas versões devolvem promise em vez de chamar o callback. Cobrimos
       * as duas: a promise só resolve se o callback não tiver resolvido antes.
       */
      if (returned && typeof (returned as PromiseLike<unknown>).then === 'function') {
        void (returned as PromiseLike<unknown>).then(onTokenize, onError)
      }
    } catch (error) {
      onError(error)
    }
  })

  const rawIp = typeof appmax.getIp === 'function' ? appmax.getIp() : appmax.ip
  const ip = rawIp instanceof Promise ? await rawIp : rawIp

  if (typeof ip !== 'string' || !ip) {
    throw new AppmaxBrowserError(
      'O Appmax JS não devolveu o IP da sessão, que a Appmax exige para criar o cliente. ' +
        'Ajuste resolveAppmax em src/lib/payments/appmax-browser.ts.',
    )
  }

  return { token, ip }
}
