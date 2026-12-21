<template>
	<!-- Otoexpert: kartu "Ajukan cuti" / "Ajukan lembur" (plan-hrms-mobile-ui.md) -->
	<div class="grid grid-cols-2 gap-3 w-full">
		<router-link
			:to="{ name: 'LeaveApplicationFormView' }"
			class="rounded-[22px] bg-white p-4 flex flex-col gap-3 active:scale-[0.98] transition-transform"
		>
			<span class="flex items-center justify-between text-[15px] font-bold text-[#0047BA]">
				{{ __("Request leave") }}
				<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" class="shrink-0">
					<path d="M12 5v14M5 12h14" />
				</svg>
			</span>
			<span>
				<span class="block text-[24px] leading-[30px] font-extrabold tracking-tight text-[#101828]">
					<template v-if="summary?.leave_balance == null">
						<span class="text-[15px] font-semibold text-[#566275]">{{ __("Not allocated") }}</span>
					</template>
					<template v-else>{{ __("{0} days", [summary.leave_balance]) }}</template>
				</span>
				<span class="block text-[13px] text-[#566275]">{{ __("Leave balance") }}</span>
			</span>
		</router-link>

		<router-link
			:to="{ name: 'OvertimeFormView' }"
			class="rounded-[22px] bg-white p-4 flex flex-col gap-3 active:scale-[0.98] transition-transform"
		>
			<span class="flex items-center justify-between text-[15px] font-bold text-[#0047BA]">
				{{ __("Request overtime") }}
				<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" class="shrink-0">
					<path d="M12 5v14M5 12h14" />
				</svg>
			</span>
			<span>
				<span class="block text-[24px] leading-[30px] font-extrabold tracking-tight text-[#101828]">
					{{ __("{0} hours", [summary?.overtime_hours ?? 0]) }}
				</span>
				<span class="block text-[13px] text-[#566275]">{{ __("Overtime this period") }}</span>
			</span>
		</router-link>
	</div>
</template>

<script setup>
import { computed, inject } from "vue"
import { homeSummary } from "@/data/homeSummary"

const __ = inject("$translate")

const summary = computed(() => homeSummary.data)
</script>
