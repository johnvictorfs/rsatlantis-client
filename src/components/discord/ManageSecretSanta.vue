<template>
  <section v-if="state || error" class="draw-tools">
    <div class="d-flex align-center">
      <h3>Gerenciar sorteio</h3>
      <v-spacer />
      <v-btn icon small aria-label="Atualizar sorteio" :disabled="loading" @click="refresh()">
        <v-icon small>fas fa-sync-alt</v-icon>
      </v-btn>
    </div>
    <p v-if="error" role="alert" class="error--text">{{ error }}</p>
    <template v-if="state">
      <p>{{ state.total }} inscrições · {{ state.assigned }} pares</p>
      <p v-if="state.complete && !state.delivery">
        Sem histórico de envio. Os participantes podem já ter recebido as mensagens.
      </p>
      <p v-if="state.delivery" aria-live="polite">
        Mensagens enviadas pelo bot: {{ state.delivery.sent }} de {{ state.total }} · {{ state.delivery.failed }} falhas
        <span v-if="state.delivery.running && !state.busy"> · Envio interrompido</span>
      </p>
      <p v-if="state.preview">Teste por DM: {{ state.preview.sent }} enviadas · {{ state.preview.failed }} falhas</p>
      <v-progress-linear v-if="state.busy" indeterminate class="mb-3" />
      <div class="actions">
        <v-btn v-if="!state.assigned" small color="primary" :disabled="locked || state.total < 2" @click="ask('roll')">
          Sortear pares
        </v-btn>
        <template v-if="state.complete">
          <v-btn small outlined :disabled="locked" @click="ask('preview')">Testar por DM</v-btn>
          <v-btn small :class="{ resend }" :color="resend ? 'warning' : 'primary'" :disabled="locked" @click="ask(resend ? 'resend' : 'send')">
            {{ resend ? 'Reenviar mensagens' : 'Enviar mensagens' }}
          </v-btn>
        </template>
      </div>
      <details v-if="state.total">
        <summary>Desfazer ou excluir</summary>
        <div class="actions">
          <v-btn v-if="state.assigned" small outlined :disabled="locked" @click="ask('clear')">Desfazer sorteio</v-btn>
          <v-btn small text color="error" :disabled="locked" @click="ask('delete')">Excluir inscrições</v-btn>
        </div>
      </details>
      <v-dialog :value="!!action" max-width="440" :persistent="loading" @input="action = ''">
        <v-card v-if="action" color="backgroundContrast">
          <v-card-title class="text-wrap">{{ choices[action][0] }}</v-card-title>
          <v-card-text>
            <p>{{ state.total }} inscrições · {{ state.assigned }} pares</p>
            {{ choices[action][1] }}
            <v-text-field v-if="word" v-model="typed" :label="'Digite ' + word + ' para confirmar'" autocomplete="off" />
          </v-card-text>
          <v-card-actions>
            <v-spacer />
            <v-btn text :disabled="loading" @click="action = ''">Cancelar</v-btn>
            <v-btn :color="word || action === 'clear' ? 'error' : 'primary'" :loading="loading"
                   :disabled="!!word && typed !== word" @click="submit">Confirmar</v-btn>
          </v-card-actions>
        </v-card>
      </v-dialog>
    </template>
  </section>
</template>
<script lang="ts">
import { Vue, Component } from 'vue-property-decorator'
import api from '@/api'

interface Counts { sent: number; failed: number; running?: boolean }
interface Draw {
  version: string
  total: number
  assigned: number
  complete: boolean
  busy: boolean
  delivery: Counts | null
  preview: Counts | null
}

@Component
export default class ManageSecretSanta extends Vue {
  state: Draw | null = null
  loading = false
  error = ''
  action = ''
  typed = ''
  timer = 0
  stopped = false
  choices: Record<string, string[]> = {
    roll: ['Sortear pares?', 'As inscrições serão encerradas. As mensagens serão enviadas em uma etapa separada.'],
    preview: ['Testar por DM?', 'Só você receberá as mensagens de todos os participantes no Discord.'],
    send: ['Enviar mensagens?', 'Cada participante receberá por DM o nome de quem vai presentear.'],
    resend: ['Reenviar mensagens?', 'Todos receberão uma DM, inclusive quem já recebeu antes.', 'REENVIAR'],
    clear: ['Desfazer sorteio?', 'Os pares serão apagados. As inscrições e as DMs já enviadas serão mantidas.'],
    delete: ['Excluir inscrições?', 'Todas as inscrições e todos os pares serão apagados permanentemente.', 'EXCLUIR']
  }

  get word() { return this.action && this.choices[this.action][2] }
  get locked() { return this.loading || !!this.error || !!this.state?.busy }
  get resend() {
    const report = this.state?.delivery
    return !report || report.sent > 0 || report.running
  }

  mounted() { this.refresh() }
  beforeDestroy() { this.stopped = true; window.clearTimeout(this.timer) }

  ask(action: string) {
    this.typed = ''
    this.action = action
  }

  async submit() {
    if (!this.action || this.locked || (this.word && this.typed !== this.word)) return
    await this.refresh(this.action)
    this.action = ''
    this.$emit('update')
  }

  async refresh(action?: string) {
    if (this.loading) return
    window.clearTimeout(this.timer)
    this.loading = true
    try {
      this.state = await api.discord.secretSanta.manage(action, this.state?.version)
      this.error = ''
      if (!this.stopped && this.state?.busy) this.timer = window.setTimeout(() => this.refresh(), 2500)
    } catch (e) {
      if (e.response?.status === 403) {
        this.state = null
        this.error = ''
      } else {
        this.error = e.response?.data?.error || 'Não foi possível consultar o bot. Atualize o sorteio.'
      }
    } finally {
      this.loading = false
    }
  }
}
</script>
<style scoped>
.draw-tools { border-top: 1px solid rgba(150,160,175,.35); margin: 16px 8px 0; padding-top: 14px; }
.draw-tools h3 { font-size: 16px; font-weight: 600; }
.draw-tools p { margin: 6px 0 12px; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; }
.actions .v-btn { text-transform: none; letter-spacing: normal; font-size: 14px; }
.actions .v-btn.resend { color: #241c08; }
summary { cursor: pointer; padding: 14px 0 8px; }
</style>
