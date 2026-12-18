// Otoexpert: selama belum absen masuk hari ini, app hanya menampilkan layar Check In.
// Syaratnya dihitung server (checkin_required di get_home_summary), lihat plan-hrms-mobile-ui.md
import { computed } from "vue"
import { homeSummary } from "@/data/homeSummary"

// Halaman yang tetap bisa dibuka: akun (untuk keluar), ajukan cuti, dan koreksi absen
const ALLOWED_ROUTES = [
	"Home",
	"Login",
	"ForgotPassword",
	"InvalidEmployee",
	"Profile",
	"Settings",
	"ChangePassword",
	"LeaveApplicationFormView",
	"LeaveApplicationDetailView",
	"AttendanceRequestFormView",
	"AttendanceRequestDetailView",
]

export const isAllowedBeforeCheckin = (routeName) => ALLOWED_ROUTES.includes(routeName)

// `fetched`: data cache dari kunjungan sebelumnya tidak dipakai untuk mengunci
export const checkinRequired = computed(() =>
	Boolean(homeSummary.fetched && homeSummary.data?.checkin_required)
)

// Status sudah diketahui (atau gagal dimuat: app tidak dikunci)
export const checkinStatusKnown = computed(() => Boolean(homeSummary.fetched || homeSummary.error))

let checkedOn = null
let pending = null

// Ambil status dari server sekali per hari, atau lagi selama masih wajib absen
export function refreshCheckinGate() {
	const today = new Date().toDateString()
	if (checkedOn === today && !checkinRequired.value) return Promise.resolve()
	if (!pending) {
		pending = homeSummary
			.reload()
			.then(() => {
				checkedOn = today
			})
			.catch(() => {})
			.finally(() => {
				pending = null
			})
	}
	return pending
}
