<template>
	<div class="w-full bg-white rounded-[22px] p-4">
		<h2 class="text-[17px] font-extrabold tracking-tight text-[#101828] m-0 mb-3">{{ __("Requests") }}</h2>

		<div v-if="showTeamRequestsTab" class="grid grid-cols-2 bg-[#E9EDF3] rounded-2xl p-1">
			<button
				type="button"
				class="h-11 rounded-xl text-[14px] font-bold text-[#101828]"
				:class="activeTab === 'My Requests' ? 'bg-white' : 'bg-transparent'"
				:aria-pressed="activeTab === 'My Requests'"
				@click="activeTab = 'My Requests'"
			>
				{{ __("Mine") }}
			</button>
			<button
				type="button"
				class="h-11 rounded-xl text-[14px] font-bold text-[#101828]"
				:class="activeTab === 'Team Requests' ? 'bg-white' : 'bg-transparent'"
				:aria-pressed="activeTab === 'Team Requests'"
				@click="activeTab = 'Team Requests'"
			>
				{{ __("Team") }}
			</button>
		</div>
		<!-- Otoexpert: judul + empty state selalu tampil supaya bagian ini tidak hilang (plan-hrms-mobile-ui.md) -->
		<div v-else class="text-base font-semibold text-gray-900">{{ __("My Requests") }}</div>

		<RequestList
			v-if="activeTab == 'My Requests'"
			:items="myRequests"
			:emptyStateMessage="__('You have no requests')"
		/>
		<RequestList
			v-else-if="activeTab == 'Team Requests'"
			:items="teamRequests"
			:teamRequests="true"
			hideEmptyState
		/>
	</div>
</template>

<script setup>
import { ref, inject, onMounted, computed, markRaw } from "vue"

import RequestList from "@/components/RequestList.vue"

import { myAttendanceRequests, myShiftRequests, teamShiftRequests, teamAttendanceRequests } from "@/data/attendance"
import { myClaims, teamClaims } from "@/data/claims"
import { myLeaves, teamLeaves } from "@/data/leaves"
import { userResource } from "@/data/user"

import AttendanceRequestItem from "@/components/AttendanceRequestItem.vue"
import ExpenseClaimItem from "@/components/ExpenseClaimItem.vue"
import LeaveRequestItem from "@/components/LeaveRequestItem.vue"
import ShiftRequestItem from "@/components/ShiftRequestItem.vue"
import OvertimeRequestItem from "@/components/OvertimeRequestItem.vue"
import { myOvertime } from "@/data/homeSummary"

import { useListUpdate } from "@/composables/realtime"

const __ = inject("$translate")
const activeTab = ref("My Requests")
const socket = inject("$socket")

const myRequests = computed(() =>
	updateRequestDetails(myLeaves, myClaims, myShiftRequests, myAttendanceRequests, myOvertimeRequests)
)

// Otoexpert: lembur (DocType "Overtime", dulu "Imogi Payroll Overtime") ikut tampil di "Pengajuan saya"
const myOvertimeRequests = computed(() => ({
	data: (myOvertime.data || []).map((row) => ({
		...row,
		doctype: "Overtime",
		creation: row.creation || row.overtime_date,
	})),
}))
myOvertime.reload()

const teamRequests = computed(() =>
	updateRequestDetails(teamLeaves, teamClaims, teamShiftRequests, teamAttendanceRequests)
)

// Only show the Team Requests tab for HR staff or when there's actually
// something pending this user's approval — otherwise it's a dead tab.
const isHRStaff = computed(() => {
	const roles = userResource.data?.roles || []
	return roles.includes("HR Manager") || roles.includes("HR User")
})

const showTeamRequestsTab = computed(() => isHRStaff.value || teamRequests.value.length > 0)

function updateRequestDetails(leaves, claims, shiftRequests, attendanceRequests, overtimeRequests) {
	const requests = [leaves, claims, shiftRequests, attendanceRequests, overtimeRequests?.value].reduce(
		(acc, resource) => acc.concat(resource?.data || []),
		[]
	)

	const componentMap = {
		"Leave Application": LeaveRequestItem,
		"Expense Claim": ExpenseClaimItem,
		"Shift Request": ShiftRequestItem,
		"Attendance Request": AttendanceRequestItem,
		Overtime: OvertimeRequestItem,
	}
	requests.forEach((request) => {
		request.component = markRaw(componentMap[request.doctype])
	})

	return getSortedRequests(requests)
}

function getSortedRequests(list) {
	// return top 10 requests sorted by posting date
	return list
		.sort((a, b) => {
			return new Date(b.creation) - new Date(a.creation)
		})
		.splice(0, 10)
}

onMounted(() => {
	useListUpdate(socket, "Leave Application", () => teamLeaves.reload())
	useListUpdate(socket, "Expense Claim", () => teamClaims.reload())
	useListUpdate(socket, "Shift Request", () => teamShiftRequests.reload())
	useListUpdate(socket, "Attendance Request", () => teamAttendanceRequests.reload())
})
</script>
