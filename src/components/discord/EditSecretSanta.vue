<template>
  <ModalCard>
    <template #title>Amigo Secreto do Discord</template>
    <template #description>
      <v-form ref="form" @submit.prevent="save">
        <p>Horário de Brasília (UTC−3)</p>
        <v-text-field
          v-model="start"
          type="datetime-local"
          label="Início das inscrições"
          :rules="[required]"
          :disabled="busy"
        />
        <v-text-field
          v-model="end"
          type="datetime-local"
          label="Data e hora do evento"
          :rules="[required]"
          :min="start"
          :error-messages="orderError"
          :disabled="busy"
        />
        <v-text-field
          v-model="premioMinimo"
          type="number"
          label="Valor mínimo do presente"
          :rules="[required]"
          :disabled="busy"
          filled
        />
      </v-form>
    </template>
    <template #actions>
      <v-spacer />
      <v-btn small text :disabled="saving" @click.stop="$emit('close')">Cancelar</v-btn>
      <v-btn small color="success darken-1" :loading="saving" :disabled="busy || !!orderError" @click.stop="save">
        Salvar
      </v-btn>
    </template>
  </ModalCard>
</template>

<script lang="ts">
import { Vue, Component } from 'vue-property-decorator'
import api from '@/api'
import { brasiliaInput, toUTC } from './eventDates'

@Component({
  components: { ModalCard: () => import('@/components/ModalCard.vue') }
})
export default class EditSecretSanta extends Vue {
  $refs!: { form: { validate(): boolean } }
  start = ''
  end = ''
  premioMinimo = '0'
  loaded = false
  saving = false

  required(value: string) {
    return !!value || 'Campo obrigatório'
  }

  get busy() {
    return !this.loaded || this.saving
  }

  get orderError() {
    return this.start && this.end && this.end <= this.start
      ? 'O evento deve ocorrer após o início das inscrições.'
      : ''
  }

  async mounted() {
    try {
      const status = await api.discord.secretSanta.status()
      this.start = brasiliaInput(status.startDate)
      this.end = brasiliaInput(status.endDate)
      this.premioMinimo = String(status.premioMinimo || 0)
      this.loaded = true
    } catch {
      this.$toasted.global.error('Erro ao carregar dados do Amigo Secreto')
      this.$emit('close')
    }
  }

  async save() {
    if (this.busy || this.orderError || !this.$refs.form.validate()) return
    this.saving = true
    try {
      await api.discord.secretSanta.updateDates(toUTC(this.start), toUTC(this.end), this.premioMinimo)
      this.$toasted.global.success('Datas do Amigo Secreto atualizadas')
      this.$emit('update')
      this.$emit('close')
    } catch {
      this.$toasted.global.error('Erro ao atualizar datas do Amigo Secreto')
    } finally {
      this.saving = false
    }
  }
}
</script>
