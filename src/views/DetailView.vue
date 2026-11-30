<script setup>
import reviewedEffectNotes from '../data/reviewedEffectNotes.json'
import { formatAnnotatedSkill, effectAnchorId } from '../utils/effectAnnotations'
import { ref, computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { loadLocalCharacterDetail } from '../data/loadCharacterDetail'
import releaseSchedule from '../data/releaseSchedule.json'
import { safeAssetUrl } from '../utils/assetUrl'
import { getSkillDescriptionForDisplay, getSkillEnergyCost, getPassiveUpgradeTone } from '../utils/skillPresentation'
import { getCharacterReleaseDates } from '../utils/characterReleaseDates'
import { getCharacterBackground, getCharacterPresentation, getCharacterKeepsakeIcon, getSkillKeepsakeUnlock, isCoreLevelEffectPending } from '../utils/characterPresentation'
import { resolveSkillNumericView, getSkillUpgradeStates } from '../utils/skillNumericView'
import SkillNumericProgression from '../components/SkillNumericProgression.vue'
import { RouterLink } from 'vue-router'
import { resolveCharacterClassPresentation } from '../utils/characterClassPresentation'
import { getCharacterById } from '../services/characterApi'

const props = defineProps({
  id: {
    type: String,
    required: true
  }
})

const router = useRouter()

const safeUrl = safeAssetUrl
const { t, locale } = useI18n()
const localCharacter = ref(null)
const apiCharacter = ref(null)
const character = computed(() => apiCharacter.value || localCharacter.value)
const presentedSkills = computed(() => getSkillUpgradeStates(
  character.value?.skills || [],
  getCharacterPresentation(character.value).skillNumericViews, locale.value,
))
const hasBaseStats = computed(() => ['atk', 'hp', 'def', 'spd'].every(key => Number.isFinite(character.value?.baseStats?.[key])))
const showSkillMedia = computed(() => activeSkillTab.value !== 'core' &&
  (!getCharacterPresentation(character.value).hideMissingSkillAnimation || !!currentExpandedSkillObj.value?.animation))
const classPresentation = computed(() => resolveCharacterClassPresentation(character.value, locale.value))
const hasPvpStats = computed(() => {
  const stats = character.value?.pvpStats
  return stats && ['atk', 'hp', 'def', 'spd'].some((key) => Number(stats[key]) > 0)
})
const activeRecommendationTab = ref('insignia')
const coreLabData = ref(null)
let activeDetailRequest = 0

const hasCompleteLocalGaleDetail = (detail) => (
  detail?.id === '100321-urplus' &&
  detail.tier === 'UR+' &&
  ['name', 'imageURL', 'type', 'faction'].every(key =>
    typeof detail[key] === 'string' && detail[key].trim().length > 0) &&
  Array.isArray(detail.skills) &&
  ['Basic', 'Ultimate', 'Passive', 'Awakening'].every(type =>
    detail.skills.some(skill => skill.type === type &&
      typeof skill.desc === 'string' && skill.desc.trim().length > 0 &&
      typeof skill.icon === 'string' && skill.icon.trim().length > 0))
)

const hasCompleteLocalChildDetail = (detail) => (
  detail?.id === '100320-urplus' &&
  detail.tier === 'UR+' &&
  ['name', 'imageURL', 'type', 'faction'].every(key =>
    typeof detail[key] === 'string' && detail[key].trim().length > 0) &&
  ['atk', 'hp', 'def', 'spd'].every(key => Number.isFinite(detail.baseStats?.[key])) &&
  Array.isArray(detail.skills) &&
  ['Basic', 'Ultimate', 'Passive', 'Awakening'].every(type =>
    detail.skills.some(skill => skill.type === type &&
      typeof skill.desc === 'string' && skill.desc.trim().length > 0 &&
      typeof skill.icon === 'string' && skill.icon.trim().length > 0))
)

const loadCharacter = async () => {
  const requestId = ++activeDetailRequest
  const id = props.id
  const language = locale.value
  apiCharacter.value = null
  localCharacter.value = null

  const localCharacterPromise = loadLocalCharacterDetail(id, language).then((result) => {
    if (requestId === activeDetailRequest) localCharacter.value = result
    return result
  })

  try {
    // These reviewed local units are not guaranteed to exist in the server catalog.
    if (id === '100321-urplus' || id === '100320-urplus') {
      const localDetail = await localCharacterPromise
      if (requestId !== activeDetailRequest) return
      if (id === '100321-urplus' ? hasCompleteLocalGaleDetail(localDetail) : hasCompleteLocalChildDetail(localDetail)) return
    }
    // The API merger accepts an object fallback; a missing Child payload is null.
    const apiLocalFallback = id === '100320-urplus' ? localCharacterPromise.then(detail => detail ?? {}) : localCharacterPromise
    if (getCharacterPresentation({ id }).preferLocalDetail) {
      const detail = await localCharacterPromise
      if (requestId !== activeDetailRequest) return
      if (detail?.id === id && detail.name && detail.imageURL &&
          ['atk', 'hp', 'def', 'spd'].every(key => Number.isFinite(detail.baseStats?.[key])) &&
          ['Basic', 'Ultimate', 'Passive', 'Awakening'].every(type =>
            detail.skills?.some(skill => skill.type === type && skill.desc && skill.icon))) return
    }
    const result = await getCharacterById(id, language, apiLocalFallback, { trackLoading: false })
    if (requestId === activeDetailRequest) apiCharacter.value = result
  } catch {
    if (requestId === activeDetailRequest && !localCharacter.value) router.push('/')
  }
}

watch([() => props.id, locale], loadCharacter, { immediate: true })

const coreData = computed(() => {
  if (!character.value || !coreLabData.value) return null
  return coreLabData.value.heroes.find(h => h.characterId === character.value.id)
})

const coreLevels = computed(() => {
  if (!coreData.value) return []
  if (coreData.value.levels.some(level => level.lv === 0 && level.isMilestone)) {
    return coreData.value.levels.filter(l => l.lv === 0 || l.isMilestone)
  }
  const milestones = coreData.value.levels.filter(l => l.lv === 1 || l.isMilestone)
  return milestones.slice(0, 2)
})

const suffixToFolder = {
  '307': 'Psykos_V2',
  '196': 'Child_Emperor_V2',
  '184': 'Boros',
  '078': 'Drive_Knight',
  '159': 'Geryuganshoop',
  '108': 'Bomb',
  '045': 'Child_Emperor',
  '003': 'SeaKing',
  '109': 'Psykos',
  '013': 'Zombie_Man',
  '029': 'Amai',
  '092': 'Bakuzan',
  '083': 'Genus',
  '001': 'Genos',
  '008': 'Mosquito_Girl'
}

const getMilestoneIcon = (milestoneIconPath, hero) => {
  if (!milestoneIconPath || !hero) return ''
  const folder = suffixToFolder[hero.iconSuffix]
  if (!folder) return milestoneIconPath

  const match = milestoneIconPath.match(/\/([^/]+)\.webp$/)
  return match ? `/Core_Skill/${folder}/${match[1]}.png` : milestoneIconPath
}

const getCoreSkillIcon = (lvl, hero) => {
  if (lvl.milestoneIcon) return getMilestoneIcon(lvl.milestoneIcon, hero)
  const folder = hero?.iconSuffix ? suffixToFolder[hero.iconSuffix] : ''
  return folder ? `/Core_Skill/${folder}/${hero.iconSuffix}_c.png` : ''
}

const goToCoreLab = (coreId) => {
  router.push({ name: 'core-lab', query: { hero: coreId } })
}

const getCharacterImage = (filename) => {
  if (!filename) return ''
  if (filename.startsWith('/')) return filename
  return new URL(`../assets/characters/${filename}`, import.meta.url).href
}

const getAccentColor = (tier) => {
  if (tier === 'UR+') return 'text-[color:var(--theme-color)]'
  return 'text-white'
}

const getBgAccentColor = (tier) => {
  if (tier === 'UR+') return 'bg-[color:var(--theme-color)]'
  return 'bg-white'
}

const getBorderAccentColor = (tier) => {
  if (tier === 'UR+') return 'border-[color:var(--theme-color)]'
  return 'border-white'
}

const themeColorHex = computed(() => {
  const t = character.value?.type?.toLowerCase() || ''
  if (t.includes('vũ trang') || t.includes('duelist')) return '#ffb300'
  if (t.includes('giác đấu') || t.includes('grappler')) return '#ff3b3b'
  if (t.includes('tâm linh') || t.includes('esper')) return '#b861ff'
  if (t.includes('công nghệ') || t.includes('hi-tech')) return '#00a8ff'
  return '#ffb300'
})

const typeIcon = computed(() => {
  const t = character.value?.type?.toLowerCase() || ''
  if (t.includes('vũ trang') || t.includes('duelist')) return '/DetailIcons/series-duelist.webp'
  if (t.includes('giác đấu') || t.includes('grappler')) return '/DetailIcons/series-grappler.webp'
  if (t.includes('tâm linh') || t.includes('esper')) return '/DetailIcons/series-esper.webp'
  if (t.includes('công nghệ') || t.includes('hi-tech')) return '/DetailIcons/series-hi-tech.webp'
  return ''
})

const tierIcon = computed(() => {
  if (character.value?.tier) {
    const safeTier = String(character.value.tier).replace(/\+/g, 'plus')
    return `/Quality/${safeTier}.png`
  }
  return ''
})

const factionIcon = computed(() => {
  const f = character.value?.faction?.toLowerCase() || ''
  if (f.includes('anh hùng') || f.includes('hero')) return '/DetailIcons/faction-hero.webp'
  if (f.includes('quái vật') || f.includes('quái nhân') || f.includes('monster')) return '/DetailIcons/faction-monster.webp'
  if (f.includes('võ thuật') || f.includes('martial')) return '/DetailIcons/faction-martial_artist.webp'
  if (f.includes('tội phạm') || f.includes('outlaw')) return '/DetailIcons/faction-outlaw.webp'
  if (f.includes('khác') || f.includes('other')) return '/DetailIcons/faction-other.webp'
  return ''
})

const themeColorRgb = computed(() => {
  const hex = themeColorHex.value
  let r = 0, g = 0, b = 0
  if (hex.length === 7) {
    r = parseInt(hex.slice(1, 3), 16)
    g = parseInt(hex.slice(3, 5), 16)
    b = parseInt(hex.slice(5, 7), 16)
  }
  return `${r}, ${g}, ${b}`
})

const activeSkillTab = ref('basic')

const expandedSkills = ref([])
const toggleSkill = (skillName) => {
  const index = expandedSkills.value.indexOf(skillName)
  if (index > -1) {
    expandedSkills.value.splice(index, 1) // Đóng
  } else {
    expandedSkills.value.push(skillName) // Mở
  }
}

const currentExpandedSkillObj = computed(() => {
  if (activeSkillTab.value === 'core' && coreData.value) {
    return {
      name: coreData.value['coreName_' + locale.value] || coreData.value.coreName || 'Core Skill'
    }
  }
  if (!character.value || !character.value.skills) return null
  const lastOpened = expandedSkills.value[expandedSkills.value.length - 1]
  if (!lastOpened) return null
  return presentedSkills.value.find(s => s.name === lastOpened)
})

const releaseDates = computed(() => getCharacterReleaseDates(
  character.value, releaseSchedule, t('detail.recommendationPending'),
))

const getSkillsByType = (category) => {
  if (!character.value || !character.value.skills) return []
  const map = {
    'basic': ['Cơ bản', 'Kỹ năng thường', 'Basic', 'Basic Skill', 'Normal Skill'],
    'ult': ['Tuyệt kĩ', 'Siêu Tuyệt kĩ', 'Tuyệt chiêu', 'Ultimate', 'Super Ultimate'],
    'passive': ['Nội tại', 'Bị động', 'Bị động cực hạn', 'Bị động 5 sao', 'Passive', 'Extreme Passive', '5-Star Passive', 'Core'],
    'awaken': ['Thức tỉnh', 'Bị động thức tỉnh', 'Thức tỉnh 2', 'Thức tỉnh 3', 'Awaken', 'Awakening', 'Awakened Passive', 'Awaken 2', 'Awaken 3']
  }
  const allowed = map[category] || []
  return presentedSkills.value.filter(s => allowed.includes(s.type))
}

const hasPendingOwnerStageUnlock = computed(() => {
  const types = new Set(getSkillsByType(activeSkillTab.value).map(skill => skill.type))
  return (getCharacterPresentation(character.value).skillNumericViews || []).some(view =>
    types.has(view.skillType) && view.stageMapping?.status === 'owner-confirmed'
    && view.stageMapping.unlockConditionsStatus === 'INCONCLUSIVE')
})

const skillCategories = computed(() => {
  const tabs = [
    { key: 'basic', label: t('detail.skill_tabs.basic') || 'Đánh Thường' },
    { key: 'ult', label: t('detail.skill_tabs.ult') || 'Tuyệt kĩ' },
    { key: 'passive', label: t('detail.skill_tabs.passive') || 'Nội tại' },
    { key: 'awaken', label: t('detail.skill_tabs.awaken') || 'Thức tỉnh' },
    { key: 'core', label: t('detail.skill_tabs.core') || 'Cốt Lõi' }
  ]
  return tabs.filter(tab => {
    if (tab.key === 'core') return !!coreData.value
    return getSkillsByType(tab.key).length > 0
  })
})

const skillTransitionName = ref('fade')
const availableSkillTabsList = ['basic', 'ult', 'passive', 'awaken', 'core']

const switchTab = (category) => {
  const oldIndex = availableSkillTabsList.indexOf(activeSkillTab.value)
  const newIndex = availableSkillTabsList.indexOf(category)
  
  if (newIndex > oldIndex) {
    skillTransitionName.value = 'slide-left'
  } else if (newIndex < oldIndex) {
    skillTransitionName.value = 'slide-right'
  } else {
    skillTransitionName.value = 'fade'
  }

  activeSkillTab.value = category
  const skillsInTab = getSkillsByType(category)
  if (skillsInTab.length > 0) {
    expandedSkills.value = [skillsInTab[0].name]
  } else {
    expandedSkills.value = []
  }
}

const presentation = computed(() => getCharacterPresentation(character.value))
const chuThichHieuUng = computed(() => {
  const effects = character.value?.effects || []
  const reviewed = reviewedEffectNotes[character.value?.id]?.effects?.[locale.value] || []
  return [...effects, ...reviewed.filter(note => !effects.some(effect => effect.term === note.term))]
})
const publicEffectTooltips = computed(() => chuThichHieuUng.value.map(effect => ({
  ...effect,
  desc: presentation.value.effectTooltips?.[locale.value]?.[effect.term] ?? effect.desc,
})))
const formatSkillDesc = (desc, skill) => formatAnnotatedSkill(
  desc, [...(skill?.effectNotes || []), ...publicEffectTooltips.value], locale.value,
)

const getSkillCost = (skill) => getSkillEnergyCost(skill, presentedSkills.value)
const numericSkillView = skill => resolveSkillNumericView(skill, getCharacterPresentation(character.value).skillNumericViews, locale.value)
const numericSkillId = skill => `skill-${character.value.id}-${presentedSkills.value.indexOf(skill)}`
const isSuperUltimate = (skill) => {
  const name = String(skill?.name || '').toLocaleLowerCase()
  return name.includes('siêu tuyệt kĩ') || name.includes('super ultimate')
}

const getSkillTitleClass = (skill) => {
  if (isSuperUltimate(skill)) return 'text-red-400'
  return expandedSkills.value.includes(skill.name)
    ? 'text-[color:var(--theme-color)]'
    : 'text-gray-300'
}

const getKeepsakeImage = (skill) => {
  if (character.value?.keepsakeIcon) {
    return character.value.keepsakeIcon
  }
  return skill?.keepsakeIcon || ''
}

const dacTinh = computed(() => {
  return character.value?.dacTinh || []
})

const getProgress = (value, max) => {
  if (!value || !max) return '0%'
  return Math.min((value / max) * 100, 100) + '%'
}

watch(() => character.value, (newChar) => {
  if (newChar) {
    activeSkillTab.value = 'basic'
    const skillsInTab = getSkillsByType('basic')
    if (skillsInTab.length > 0) {
      expandedSkills.value = [skillsInTab[0].name]
    } else {
      expandedSkills.value = []
    }
  }
}, { immediate: true })

onMounted(() => {
  window.scrollToEffectDetail = (rawTerm) => {
    const cleanSearch = effectAnchorId(rawTerm).replace('effect-', '')
    let el = document.getElementById('effect-' + cleanSearch)
    
    if (!el) {
      const allEffects = document.querySelectorAll('[id^="effect-"]')
      const searchWords = rawTerm.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length >= 4)
      
      let bestMatch = Array.from(allEffects).find(e => {
        const titleSpan = e.querySelector('span:first-child')
        if (!titleSpan) return false
        const titleText = titleSpan.innerText.toLowerCase()
        return searchWords.some(w => titleText.includes(w))
      })
      
      if (!bestMatch) {
         const prefix = cleanSearch.substring(0, 4)
         if (prefix.length >= 4) {
             bestMatch = Array.from(allEffects).find(e => e.id.replace('effect-', '').startsWith(prefix))
         }
      }
      el = bestMatch
    }
    
    if (el) {
      el.scrollIntoView({behavior: 'smooth', block: 'center'})
      el.classList.remove('flash-highlight')
      void el.offsetWidth
      el.classList.add('flash-highlight')
    }
  }
})
const skillsSectionRef = ref(null)
const skillsMediaReady = ref(false)
let skillsObserver = null
let coreLabPromise = null

const loadDeferredSkillData = () => {
  skillsMediaReady.value = true
  if (!coreLabPromise) {
    coreLabPromise = import('../data/coreLab.json').then((module) => {
      coreLabData.value = module.default
      return module.default
    })
  }
  return coreLabPromise
}

watch(skillsSectionRef, (section) => {
  if (!section) return
  if (typeof IntersectionObserver !== 'function') {
    loadDeferredSkillData()
    return
  }
  skillsObserver?.disconnect()
  skillsObserver = new IntersectionObserver((entries) => {
    if (!entries.some(entry => entry.isIntersecting)) return
    skillsObserver?.disconnect()
    skillsObserver = null
    loadDeferredSkillData()
  }, { rootMargin: '200px 0px' })
  skillsObserver.observe(section)
}, { flush: 'post' })

onBeforeUnmount(() => {
  skillsObserver?.disconnect()
  skillsObserver = null
  if (window.scrollToEffectDetail) delete window.scrollToEffectDetail
})
</script>

<template>
  <main class="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 bg-[#0b0c10] min-h-screen text-white font-sans overflow-x-hidden transition-colors duration-500" :style="{ '--theme-color': themeColorHex, '--theme-color-rgb': themeColorRgb }">
    <div v-if="!character" class="text-center text-white text-xl mt-20 font-mono tracking-widest animate-pulse">
      Đang tải dữ liệu lưu trữ...
    </div>

    <!-- HEADER HERO SECTION -->
    <div v-if="character" class="relative w-full rounded-2xl overflow-hidden mb-8 border border-white/5 bg-gradient-to-br from-[#12131a] to-[#0b0c10] shadow-2xl pb-16 pt-8 pl-10 pr-10 character-hero" :class="{ 'has-character-background': getCharacterBackground(character) }" :style="{ '--character-background': getCharacterBackground(character) }">
      
      <!-- Background Character Image -->
      <img
        :src="safeUrl(getCharacterImage(character.imageURL))"
        :srcset="character.imageSrcset || undefined"
        sizes="(max-width: 640px) 60vw, (max-width: 1024px) 50vw, 600px"
        :width="character.imageWidth || 600"
        :height="character.imageHeight || 720"
        loading="eager"
        fetchpriority="high"
        decoding="async"
        class="absolute right-0 bottom-0 h-[90%] w-[60%] lg:w-[50%] max-w-[600px] object-contain object-right-bottom opacity-60 z-0 pointer-events-none drop-shadow-2xl animate-detail-float"
        style="mask-image: linear-gradient(to top, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 90%, rgba(0,0,0,0) 100%), linear-gradient(to left, rgba(0,0,0,1) 75%, rgba(0,0,0,0) 100%); mask-composite: intersect; -webkit-mask-image: linear-gradient(to top, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 90%, rgba(0,0,0,0) 100%), linear-gradient(to left, rgba(0,0,0,1) 75%, rgba(0,0,0,0) 100%); -webkit-mask-composite: source-in;"
        :alt="character.name"
      />
      <!-- Gradient overlay for text readability -->
      <div class="absolute inset-0 bg-gradient-to-r from-[#0b0c10] via-[#0b0c10]/80 to-transparent z-0 pointer-events-none"></div>

      <div class="relative z-10 w-full md:w-2/3 lg:w-1/2 flex flex-col justify-start">
        
        <!-- TÊN NHÂN VẬT -->
        <h1 class="text-5xl lg:text-7xl font-black tracking-tight text-white drop-shadow-2xl uppercase mt-6 mb-2">
          {{ character.name }}
        </h1>
        
        <p class="text-[color:var(--theme-color)] font-bold text-xl drop-shadow-lg mb-4">{{ character.type }}</p>
        
        <p v-if="character.intro && !presentation.hideHeroIntro" class="text-gray-300 text-sm leading-relaxed mb-4">{{ character.intro }}</p>

        <!-- Rarity Badge -->
        <div class="mb-4 animate-pulse">
          <img v-if="tierIcon" :src="tierIcon" :alt="character.tier" width="75" height="32" decoding="async" class="h-8 w-auto object-contain drop-shadow-[0_0_15px_rgba(var(--theme-color-rgb),0.8)]" />
        </div>

        <div class="flex flex-col space-y-4 mb-10">
          <div class="flex items-center space-x-4">
            <span class="bg-[color:var(--theme-color)] text-[#000000] font-black text-xs tracking-widest px-3 py-1 rounded shadow-sm w-[84px] text-center antialiased flex items-center justify-center leading-none" style="font-family: Arial, sans-serif;">{{ t("detail.typeLabel") }}</span>
            <div class="flex items-center gap-2.5">
              <img v-if="typeIcon" :src="typeIcon" width="24" height="24" decoding="async" class="h-6 w-6 object-contain drop-shadow-md" alt="" />
              <span class="text-white font-bold text-lg drop-shadow-md">{{ character.type }}</span>
            </div>
          </div>
          
          <div class="flex items-center space-x-4">
            <span class="bg-[color:var(--theme-color)] text-[#000000] font-black text-xs tracking-widest px-3 py-1 rounded shadow-sm w-[84px] text-center antialiased flex items-center justify-center leading-none" style="font-family: Arial, sans-serif;">{{ t("detail.factionLabel") }}</span>
            <div class="flex items-center gap-2.5">
              <img v-if="factionIcon" :src="factionIcon" width="24" height="24" decoding="async" class="h-6 w-6 object-contain drop-shadow-md" alt="" />
              <span class="text-white font-bold text-lg drop-shadow-md">{{ character.faction }}</span>
            </div>
          </div>

          <div v-if="classPresentation.classLevel" class="flex items-center space-x-4">
            <span class="bg-[color:var(--theme-color)] text-[#000000] font-black text-xs tracking-widest px-3 py-1 rounded shadow-sm w-[84px] text-center antialiased flex items-center justify-center leading-none" style="font-family: Arial, sans-serif;">{{ locale === 'en' ? 'CLASS' : 'CẤP' }}</span>
            <div class="flex items-center gap-2.5">
              <img v-if="classPresentation.icon" :src="safeUrl(classPresentation.icon)" :alt="classPresentation.label" width="24" height="24" decoding="async" class="h-6 w-6 object-contain drop-shadow-md" />
              <span class="text-white font-bold text-lg drop-shadow-md">{{ classPresentation.label }}</span>
            </div>
          </div>
          
          <div class="flex items-center space-x-4">
            <span class="bg-[color:var(--theme-color)] text-[#000000] font-black text-xs tracking-widest px-3 py-1 rounded shadow-sm w-[84px] text-center antialiased flex items-center justify-center leading-none" style="font-family: Arial, sans-serif;">{{ t("detail.roleLabel") }}</span>
            <span class="text-white font-bold text-lg drop-shadow-md">{{ character.roles?.join(', ') || character.type }}</span>
          </div>
        </div>

        <!-- ĐẶC TÍNH -->
        <div class="mb-10" v-if="dacTinh && dacTinh.length > 0">
          <p class="text-[color:var(--theme-color)] font-extrabold text-[13px] tracking-widest uppercase mb-4 drop-shadow-md">{{ t("detail.traitsLabel") }}</p>
          <div class="flex flex-wrap gap-2">
            <div v-for="dt in dacTinh" :key="dt" class="border border-[color:var(--theme-color)]/50 text-[color:var(--theme-color)] font-bold text-[12px] px-3 py-1 rounded-md uppercase tracking-wider bg-[#161821] shadow-sm">
              {{ dt }}
            </div>
          </div>
        </div>

        <!-- DUYÊN -->
        <div class="mb-8 flex flex-col gap-3">
          <div>
            <p class="text-[color:var(--theme-color)] font-extrabold text-[13px] tracking-widest uppercase mb-3 drop-shadow-md">{{ t('detail.bond') }}</p>
            
            <div v-if="character.bondList" class="flex items-center gap-2 border border-gray-600 rounded-full px-3 py-1 bg-[#12131a] w-max mb-5">
              <svg class="w-3.5 h-3.5 text-[#00d8b6] fill-current flex-shrink-0" viewBox="0 0 24 24" style="transform: rotate(90deg);"><path d="M12 2L22 7.77V16.23L12 22L2 16.23V7.77L12 2Z"/></svg>
              <span class="text-white text-[12px] font-bold">{{ character.bondList }}</span>
            </div>

            <div class="inline-block bg-[color:var(--theme-color)] text-[#000000] font-black text-[12px] px-5 py-1 skew-x-[-12deg] shadow-lg mb-1" style="font-family: Arial, sans-serif; font-weight: 900;">
              <span class="inline-block skew-x-[12deg] tracking-wide">{{ character.duyen || t('detail.none') }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <section v-if="character && getCharacterPresentation(character).keepsakeImageOnly" class="mb-8 flex items-center gap-4 rounded-xl border border-white/10 bg-[#12131a] p-4" data-keepsake-image-only>
      <img :src="safeUrl(getCharacterKeepsakeIcon(character))" :alt="locale === 'en' ? 'Keepsake' : 'Kỷ vật'" width="80" height="80" loading="lazy" decoding="async" class="h-20 w-20 shrink-0 object-contain" />
      <div class="min-w-0">
        <h2 class="font-bold text-white">{{ locale === 'en' ? 'Keepsake' : 'Kỷ vật' }}</h2>

      </div>
    </section>

    <template v-if="character">
    <!-- STATS & BIO SECTION -->
    <div class="flex flex-col xl:flex-row gap-6 mb-12">
      <!-- 3 STAT PANELS -->
      <div class="w-full xl:w-3/4 grid grid-cols-1 md:grid-cols-3 gap-6">
        
        <!-- BASE STATS -->
        <div class="bg-[#12131a] rounded-xl border border-gray-800 p-6 flex flex-col">
          <div class="flex items-center mb-6">
            <span class="text-[#ffb300] font-bold text-xs tracking-widest uppercase">{{ t('detail.baseStats') }}</span>
            <div class="flex-grow h-px bg-gray-800 ml-4"></div>
          </div>
          
          <p v-if="!hasBaseStats" data-base-stats-pending class="text-sm text-gray-400">{{ locale === 'en' ? 'ATK, HP, DEF and SPD await character-specific source verification.' : 'Công, Máu, Thủ và Tốc đang chờ nguồn xác minh riêng cho nhân vật.' }}</p>
          <div v-else class="space-y-4">
            <div>
              <div class="flex justify-between items-end mb-1">
                <span class="text-white text-sm font-bold flex items-center gap-2">
                  <span class="text-[#ffb300]">⚔️</span> {{ t('detail.atk') }}
                </span>
                <span class="text-white font-black text-lg">{{ character.baseStats?.atk?.toLocaleString() }}</span>
              </div>
              <div class="w-full bg-gray-800 h-1.5 rounded-full overflow-hidden">
                <div class="bg-[#ffb300] h-full" :style="{ width: getProgress(character.baseStats?.atk, 1500) }"></div>
              </div>
            </div>

            <div>
              <div class="flex justify-between items-end mb-1">
                <span class="text-white text-sm font-bold flex items-center gap-2">
                  <span class="text-[#00d8b6]">💖</span> {{ t('detail.hp') }}
                </span>
                <span class="text-white font-black text-lg">{{ character.baseStats?.hp?.toLocaleString() }}</span>
              </div>
              <div class="w-full bg-gray-800 h-1.5 rounded-full overflow-hidden">
                <div class="bg-[#ffb300] h-full" :style="{ width: getProgress(character.baseStats?.hp, 6000) }"></div>
              </div>
            </div>

            <div>
              <div class="flex justify-between items-end mb-1">
                <span class="text-white text-sm font-bold flex items-center gap-2">
                  <span class="text-blue-400">🛡️</span> {{ t('detail.def') }}
                </span>
                <span class="text-white font-black text-lg">{{ character.baseStats?.def?.toLocaleString() }}</span>
              </div>
              <div class="w-full bg-gray-800 h-1.5 rounded-full overflow-hidden">
                <div class="bg-[#ffb300] h-full" :style="{ width: getProgress(character.baseStats?.def, 300) }"></div>
              </div>
            </div>

            <div>
              <div class="flex justify-between items-end mb-1">
                <span class="text-white text-sm font-bold flex items-center gap-2">
                  <span class="text-green-400">👟</span> {{ t('detail.spd') }}
                </span>
                <span class="text-white font-black text-lg">{{ character.baseStats?.spd?.toLocaleString() }}</span>
              </div>
              <div class="w-full bg-gray-800 h-1.5 rounded-full overflow-hidden">
                <div class="bg-[#ffb300] h-full" :style="{ width: getProgress(character.baseStats?.spd, 200) }"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- HISTORY (LICH SU) -->
        <div class="bg-[#12131a] rounded-xl border border-gray-800 p-6 flex flex-col" v-if="releaseDates || character.provenance?.releaseStatus === 'UNKNOWN_NO_EVENTS_ADDED'">
          <div class="flex items-center mb-6">
            <span class="text-[#ffb300] font-bold text-xs tracking-widest uppercase">{{ t('detail.history') }}</span>
            <div class="flex-grow h-px bg-gray-800 ml-4"></div>
          </div>
          
          <p v-if="character.provenance?.releaseStatus === 'UNKNOWN_NO_EVENTS_ADDED'" data-history-pending class="text-sm text-gray-400">{{ locale === 'en' ? 'Banner dates and servers are not yet verified.' : 'Ngày banner và máy chủ chưa được xác minh.' }}</p>
          <div v-if="releaseDates" class="flex flex-col gap-4">
            <!-- TRUNG -->
            <div>
              <div class="text-[#ef4444] font-bold text-xs tracking-widest uppercase mb-4 flex items-center gap-2">
                <span class="w-2 h-2 rounded-full bg-[#ef4444] shadow-[0_0_8px_#ef4444]"></span> {{ t('detail.serverTrung') }}
              </div>
              <div class="flex flex-col gap-3 pl-4 border-l-2 border-[#ef4444]/30 ml-1">
                <div class="flex justify-between items-center gap-2">
                  <span class="text-gray-400 font-bold text-xs uppercase tracking-widest whitespace-nowrap flex-shrink-0">{{ releaseDates.precision === 'month' ? (locale === 'en' ? 'Release month' : 'Tháng ra mắt') : t('detail.releaseDate') }}</span>
                  <span class="text-white font-black text-sm lg:text-base tracking-widest text-right">{{ releaseDates.trungRelease }}</span>
                </div>
                <div class="flex justify-between items-center gap-2">
                  <span class="text-gray-400 font-bold text-xs uppercase tracking-widest whitespace-nowrap flex-shrink-0">{{ releaseDates.precision === 'month' ? (locale === 'en' ? 'Return month' : 'Tháng trở lại') : t('detail.returnDate') }}</span>
                  <span class="text-white font-black text-sm lg:text-base tracking-widest text-right">{{ releaseDates.trungReturn }}</span>
                </div>
              </div>
            </div>

            <div class="h-px w-full bg-gray-800/50 my-1"></div>

            <!-- SEA -->
            <div>
              <div class="text-[#3b82f6] font-bold text-xs tracking-widest uppercase mb-4 flex items-center gap-2">
                <span class="w-2 h-2 rounded-full bg-[#3b82f6] shadow-[0_0_8px_#3b82f6]"></span> {{ t('detail.serverSea') }}
              </div>
              <div class="flex flex-col gap-3 pl-4 border-l-2 border-[#3b82f6]/30 ml-1">
                <div class="flex justify-between items-center gap-2">
                  <span class="text-gray-400 font-bold text-xs uppercase tracking-widest whitespace-nowrap flex-shrink-0">{{ releaseDates.precision === 'month' ? (locale === 'en' ? 'Release month' : 'Tháng ra mắt') : t('detail.releaseDate') }}</span>
                  <span class="text-white font-black text-sm lg:text-base tracking-widest text-right">{{ releaseDates.seaRelease }}<small v-if="releaseDates.seaReleasePlanned" class="block text-xs font-semibold tracking-normal text-gray-400">{{ t('home.planned') }}</small></span>
                </div>
                <div class="flex justify-between items-center gap-2">
                  <span class="text-gray-400 font-bold text-xs uppercase tracking-widest whitespace-nowrap flex-shrink-0">{{ releaseDates.precision === 'month' ? (locale === 'en' ? 'Return month' : 'Tháng trở lại') : t('detail.returnDate') }}</span>
                  <span class="text-white font-black text-sm lg:text-base tracking-widest text-right">{{ releaseDates.seaReturn }}<small v-if="releaseDates.seaReturnPlanned" class="block text-xs font-semibold tracking-normal text-gray-400">{{ t('home.planned') }}</small></span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- PVP STATS -->
        <div v-if="hasPvpStats" class="bg-[#12131a] rounded-xl border border-gray-800 p-6 flex flex-col">
          <div class="flex items-center mb-6">
            <span class="text-[#ffb300] font-bold text-xs tracking-widest uppercase">{{ t("detail.pvpStatsLabel") }}</span>
            <div class="flex-grow h-px bg-gray-800 ml-4"></div>
          </div>
          <div class="grid grid-cols-4 gap-2 mb-6">
            <div class="border border-gray-700 rounded-lg p-2 text-center">
              <span class="text-white font-black text-xl lg:text-2xl block">{{ character.pvpStats?.atk ?? 0 }}</span>
              <span class="text-gray-400 text-[11px] font-bold tracking-widest uppercase">ATK</span>
            </div>
            <div class="border border-gray-700 rounded-lg p-2 text-center">
              <span class="text-white font-black text-xl lg:text-2xl block">{{ character.pvpStats?.hp ?? 0 }}</span>
              <span class="text-gray-400 text-[11px] font-bold tracking-widest uppercase">HP</span>
            </div>
            <div class="border border-gray-700 rounded-lg p-2 text-center">
              <span class="text-white font-black text-xl lg:text-2xl block">{{ character.pvpStats?.def ?? 0 }}</span>
              <span class="text-gray-400 text-[11px] font-bold tracking-widest uppercase">DEF</span>
            </div>
            <div class="border border-gray-700 rounded-lg p-2 text-center">
              <span class="text-white font-black text-xl lg:text-2xl block">{{ character.pvpStats?.spd ?? 0 }}</span>
              <span class="text-gray-400 text-[11px] font-bold tracking-widest uppercase">SPD</span>
            </div>
          </div>
          <router-link :to="{ name: 'mastery', query: { character: character.id } }" class="block border border-gray-600 rounded-lg p-2 text-center text-gray-300 text-xs font-bold tracking-widest uppercase hover:border-[#ffb300] hover:text-[#ffb300] transition-colors">
            ◆ {{ t("detail.masteryLabel") }} →
          </router-link>
        </div>
      </div>

      <!-- KHẮC CHẾ PANEL (ĐANG PHÁT TRIỂN) -->
      <div class="w-full xl:w-1/4 bg-[#12131a] rounded-xl border border-gray-800 p-6 flex flex-col justify-between">
        <div>
          <div class="flex items-center mb-5">
            <span class="text-[#ffb300] font-bold text-xs tracking-widest uppercase">{{ t("detail.bioLabel") }}</span>
            <div class="flex-grow h-px bg-gray-800 ml-4"></div>
          </div>

          <div class="rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-4 text-center">
            <span class="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-yellow-400">
              <span class="w-2 h-2 rounded-full bg-yellow-400 animate-pulse"></span>
              {{ locale === 'vi' ? 'ĐANG PHÁT TRIỂN' : 'IN DEVELOPMENT' }}
            </span>
            <p class="mt-2 text-[11px] text-gray-400 leading-relaxed">
              {{ locale === 'vi'
                 ? 'Tính năng phân tích tướng khắc chế đang được đội ngũ phát triển.'
                 : 'Counter character analysis feature is currently under development.' }}
            </p>
          </div>

          <p v-if="character.bio" class="text-gray-300 text-xs leading-relaxed whitespace-pre-line border-t border-gray-800/80 pt-4 mt-4">
            {{ character.bio }}
          </p>
        </div>
      </div>
    </div>

    <!-- SKILLS SECTION WITH TABS AND ANIMATION -->
    <div ref="skillsSectionRef" data-testid="character-skills" class="deferred-detail-section mb-16">
      <template v-if="skillsMediaReady">
      <div class="flex items-center mb-6">
        <span class="text-[#ffb300] font-bold text-xs tracking-widest uppercase">{{ t("detail.skillsLabel") }}</span>
        <div class="flex-grow h-px bg-gray-800 ml-4"></div>
      </div>

      <!-- TABS HEADER -->
      <div class="flex flex-wrap gap-2 mb-6">
        <button 
          v-for="category in skillCategories" 
          :key="category.key"
          @click="switchTab(category.key)"
          class="px-6 py-3 rounded-lg font-bold text-xs tracking-widest uppercase transition-all duration-300 border"
          :class="activeSkillTab === category.key 
            ? 'bg-gradient-to-r from-[color:var(--theme-color)] to-yellow-600 text-black border-[color:var(--theme-color)] shadow-[0_0_15px_rgba(var(--theme-color-rgb),0.4)]' 
            : 'bg-[#12131a] text-gray-400 border-gray-800 hover:border-gray-600 hover:text-white'"
        >
          {{ category.label }}
        </button>
      </div>

      <!-- TAB CONTENT -->
      <transition :name="skillTransitionName" mode="out-in">
        <div :key="activeSkillTab" class="grid grid-cols-1 lg:grid-cols-5 gap-8 bg-[#0d0e14] p-6 rounded-2xl border border-gray-800 shadow-inner">
        
        <!-- LEFT: ANIMATION PLAYER -->
        <div v-if="showSkillMedia" data-skill-media class="lg:col-span-2 relative w-full aspect-video bg-[#05060a] rounded-xl border border-gray-800 overflow-hidden shadow-2xl flex items-center justify-center group">
          
          <template v-if="skillsMediaReady && currentExpandedSkillObj?.animation">
            <video v-if="currentExpandedSkillObj.animation.endsWith('.mp4')" :src="safeUrl(currentExpandedSkillObj.animation.startsWith('/') ? currentExpandedSkillObj.animation : getCharacterImage(currentExpandedSkillObj.animation))" autoplay loop muted playsinline preload="metadata" class="absolute inset-0 w-full h-full object-cover z-0"></video>
            <img v-else :src="safeUrl(currentExpandedSkillObj.animation.startsWith('/') ? currentExpandedSkillObj.animation : getCharacterImage(currentExpandedSkillObj.animation))" loading="lazy" fetchpriority="low" decoding="async" class="absolute inset-0 w-full h-full object-cover z-0" alt="" />
            <div class="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent z-10 pointer-events-none"></div>
          </template>
          <template v-else>
            <div class="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent z-10 pointer-events-none"></div>
            <div class="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-500 via-transparent to-transparent group-hover:opacity-40 transition-opacity duration-700"></div>
            
            <div class="z-20 text-center px-4">
              <span class="text-4xl block mb-2 opacity-50">🎬</span>
              <span class="text-[color:var(--theme-color)] font-bold text-lg mb-1 block">{{ currentExpandedSkillObj?.name || t('detail.selectSkill') }}</span>
              <span class="text-gray-500 font-bold text-xs tracking-widest uppercase">{{ t("detail.animUpdatingSmall") }}</span>
            </div>
          </template>

          <div class="absolute inset-0 border border-[color:var(--theme-color)]/20 rounded-xl z-30 pointer-events-none shadow-[inset_0_0_20px_rgba(var(--theme-color-rgb),0.1)]"></div>
        </div>

        <!-- RIGHT: SKILL CARDS LIST -->
        <div
          class="flex flex-col gap-4 overflow-y-auto pr-2 custom-scrollbar"
          data-testid="character-skills-content"
          :class="[!showSkillMedia ? 'lg:col-span-5' : 'lg:col-span-3', !showSkillMedia && getCharacterPresentation(character).hideMissingSkillAnimation ? '' : 'max-h-[400px]']"
        >
          <template v-if="activeSkillTab === 'core' && coreData">
            <div 
              v-for="(lvl, index) in coreLevels" 
              :key="lvl.lv" 
              :data-core-level="lvl.lv"
              class="border border-[color:var(--theme-color)]/30 rounded-lg flex flex-col relative overflow-hidden transition-all duration-300 bg-[#12131a] flex-shrink-0"
            >
              <div class="p-4 flex justify-between items-center bg-gradient-to-r from-[color:var(--theme-color)]/10 to-transparent">
                <div class="flex items-center gap-4">
                  <div class="w-14 h-14 flex-shrink-0 rounded-full border-2 border-[color:var(--theme-color)] flex items-center justify-center bg-gray-900 shadow-[0_0_10px_rgba(var(--theme-color-rgb),0.3)] overflow-hidden">
                    <img v-if="getCoreSkillIcon(lvl, coreData)" :src="safeUrl(getCoreSkillIcon(lvl, coreData))" :alt="`Core Level ${lvl.lv}`" width="56" height="56" loading="lazy" fetchpriority="low" decoding="async" class="w-full h-full object-cover transform scale-110" />
                    <span v-else class="text-[color:var(--theme-color)] font-black text-2xl">{{ lvl.lv }}</span>
                  </div>
                  <h3 class="font-bold text-lg text-[color:var(--theme-color)]">
                    {{ isCoreLevelEffectPending(coreData, lvl) ? `Core — Lv ${lvl.lv}` : (lvl['coreName_' + $i18n.locale] || lvl.coreName_vi || (index === 0 ? t('detail.coreBase') : t('detail.coreMilestone', { level: lvl.lv }))) }}
                  </h3>
                </div>
                <div class="bg-gray-800 border border-gray-700 text-gray-400 text-[10px] font-bold px-2 py-1 rounded uppercase tracking-widest">
                  LV {{ lvl.lv }}
                </div>
              </div>
              <div class="p-4 pt-2">
                <p v-if="isCoreLevelEffectPending(coreData, lvl)" class="text-sm text-gray-400 leading-relaxed" data-core-effect-pending>{{ t('corelab.effectVerificationPending') }}</p>
                <p v-else class="text-sm text-gray-300 leading-relaxed" v-html="formatSkillDesc(lvl['coreEffect_' + $i18n.locale] || lvl.coreEffect_vi || lvl['reward_' + $i18n.locale] || lvl.reward_vi)"></p>
              </div>
            </div>
            
            <button @click="goToCoreLab(coreData.coreHeId)" class="w-full mt-2 py-4 bg-gradient-to-r from-[color:var(--theme-color)] to-yellow-600 text-[#000000] font-black text-sm uppercase tracking-widest rounded-lg shadow-[0_0_15px_rgba(var(--theme-color-rgb),0.3)] hover:brightness-110 hover:shadow-[0_0_25px_rgba(var(--theme-color-rgb),0.5)] transition-all flex items-center justify-center gap-2 flex-shrink-0">
              <svg class="w-5 h-5 fill-current" viewBox="0 0 24 24"><path d="M19 3H5C3.89 3 3 3.89 3 5V19C3 20.11 3.89 21 5 21H19C20.11 21 21 20.11 21 19V5C21 3.89 20.11 3 19 3ZM19 19H5V5H19V19ZM17 12H13V8H11V12H7V14H11V18H13V14H17V12Z"/></svg>
              {{ t('detail.viewCoreLab') }}
            </button>
          </template>
          
          <template v-else-if="getSkillsByType(activeSkillTab).length > 0">
            <div 
              v-for="skill in getSkillsByType(activeSkillTab)" 
              :key="skill.name" 
              class="border border-gray-800 rounded-lg flex flex-col relative overflow-hidden transition-all duration-300 cursor-pointer flex-shrink-0"
              :class="expandedSkills.includes(skill.name) ? 'bg-gradient-to-br from-[#161821] to-[#12131a] border-gray-600' : 'bg-[#12131a] hover:bg-[#161821]'"
              @click="toggleSkill(skill.name)"
            >
              
              <!-- Skill Header -->
              <div class="p-4 flex justify-between items-center gap-2" :class="{ 'has-pending-upgrade': getSkillKeepsakeUnlock(skill, character)?.status === 'PENDING' }">
                <div class="flex items-center gap-3 min-w-0">
                  <div class="w-14 h-14 flex-shrink-0 rounded-full border-2 border-[color:var(--theme-color)] flex items-center justify-center bg-gray-900 shadow-[0_0_10px_rgba(var(--theme-color-rgb),0.3)] overflow-hidden">
                    <img v-if="skill.icon" :src="safeUrl(skill.icon)" width="56" height="56" loading="lazy" fetchpriority="low" decoding="async" class="w-full h-full object-cover transform scale-110" alt="" />
                    <span v-else class="text-2xl opacity-80">💥</span>
                  </div>
                  <div class="flex flex-wrap items-center gap-2 min-w-0">
                    <h3 class="font-bold text-lg transition-colors" :class="getSkillTitleClass(skill)">{{ skill.name }}</h3>
                    
                    <!-- KEEPSAKE BADGE -->
                    <span v-if="getSkillKeepsakeUnlock(skill, character)?.status === 'PENDING'" class="flex flex-wrap items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-red-900/80 to-red-600/50 border border-red-500/50 rounded-full max-w-full shadow-[0_0_10px_rgba(255,0,0,0.4)]" data-super-upgrade-pending @click.stop>
                      <span class="text-xs text-red-100 uppercase tracking-wider font-bold">{{ t('detail.unlockedBy') }}</span>
                      <img v-if="getSkillKeepsakeUnlock(skill, character).icon" :src="safeUrl(getSkillKeepsakeUnlock(skill, character).icon)" width="40" height="40" loading="lazy" decoding="async" class="h-10 w-10 object-contain flex-shrink-0" :alt="locale === 'en' ? 'Keepsake' : 'Kỷ vật'" />
                    </span>
                    <component :is="getSkillKeepsakeUnlock(skill, character)?.detailAvailable ? RouterLink : 'span'" v-else-if="getSkillKeepsakeUnlock(skill, character)" :to="getSkillKeepsakeUnlock(skill, character).detailAvailable ? `/keepsake/${character.id}` : undefined" class="flex flex-wrap items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-red-900/80 to-red-600/50 border border-red-500/50 rounded-full max-w-full shadow-[0_0_10px_rgba(255,0,0,0.4)]" data-keepsake-unlock @click.stop>
                      <span class="text-xs text-red-100 uppercase tracking-wider font-bold">{{ t("detail.unlockedBy") }}</span>
                      <img :src="safeUrl(getSkillKeepsakeUnlock(skill, character).icon)" width="40" height="40" loading="lazy" fetchpriority="low" decoding="async" class="h-10 w-10 object-contain flex-shrink-0" :alt="locale === 'en' ? 'Keepsake' : 'Kỷ vật'" />
                    </component>

                    <!-- Stars for Extreme Passives -->
                    <div v-if="getPassiveUpgradeTone(skill) === 'base-stars'" class="inline-flex items-center gap-3 bg-yellow-900/30 border border-yellow-500/50 rounded-full px-4 py-1.5"><span class="text-xs text-yellow-100 uppercase tracking-wider font-bold">{{ t("detail.unlockedBy") }}</span><div class="text-[#ffb300] text-xs drop-shadow-[0_0_5px_rgba(255,179,0,0.8)]">★★</div></div>
                    <div v-if="getPassiveUpgradeTone(skill) === 'gold'" class="inline-flex items-center gap-3 bg-yellow-900/30 border border-yellow-500/50 rounded-full px-4 py-1.5"><span class="text-xs text-yellow-100 uppercase tracking-wider font-bold">{{ t("detail.unlockedBy") }}</span><div class="text-[#ffb300] text-xs drop-shadow-[0_0_5px_rgba(255,179,0,0.8)]">★★★★★</div></div>
                    <div v-if="getPassiveUpgradeTone(skill) === 'purple'" class="inline-flex items-center gap-3 bg-purple-900/30 border border-purple-500/50 rounded-full px-4 py-1.5"><span class="text-xs text-purple-100 uppercase tracking-wider font-bold">{{ t("detail.unlockedBy") }}</span><div class="text-purple-400 text-xs drop-shadow-[0_0_5px_rgba(168,85,247,0.8)]">★★★★★</div></div>
                  </div>
                </div>
                
                <div class="flex items-center gap-4">
                  <div v-if="getSkillCost(skill) > 0" class="bg-[#1a2235] border border-blue-500/40 text-blue-300 text-xs font-bold px-3 py-1.5 rounded flex items-center gap-1.5 shadow-[0_0_8px_rgba(59,130,246,0.3)] flex-shrink-0" title="Chi phí Năng Lượng">
                    <svg class="w-3.5 h-3.5 fill-current text-blue-400 drop-shadow-[0_0_3px_rgba(59,130,246,0.8)]" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path d="M11.5 2C11.5 2 4.5 10.5 4.5 15.5C4.5 19.642 7.858 23 12 23C16.142 23 19.5 19.642 19.5 15.5C19.5 10.5 12.5 2 12.5 2H11.5ZM12 4.886C13.084 7.234 17.5 12.544 17.5 15.5C17.5 18.538 15.038 21 12 21C8.962 21 6.5 18.538 6.5 15.5C6.5 12.544 10.916 7.234 12 4.886Z"/>
                    </svg>
                    {{ getSkillCost(skill) }}
                  </div>
                  <div class="text-gray-500 transform transition-transform duration-300" :class="expandedSkills.includes(skill.name) ? 'rotate-180' : ''">
                    ▼
                  </div>
                </div>
              </div>

              <!-- Skill Description (Expandable) -->
              <div 
                class="overflow-hidden transition-all duration-300"
                :class="{ 'max-h-0 opacity-0': !expandedSkills.includes(skill.name),
                  'max-h-[1000px] opacity-100': expandedSkills.includes(skill.name) }"
              >
                <div class="p-4 pt-0 border-t border-gray-800/50 mt-2">
                  <SkillNumericProgression v-if="numericSkillView(skill)" :view="numericSkillView(skill)" :id="numericSkillId(skill)" :format-description="formatSkillDesc" />
                  <p v-else class="text-sm text-gray-300 leading-relaxed mt-4 whitespace-pre-line" v-html="formatSkillDesc(getSkillDescriptionForDisplay(skill), skill)"></p>
                </div>
              </div>

            </div>
            <p v-if="getSkillsByType(activeSkillTab).some(skill => skill.presentationSource === 'source-verified')" class="text-xs text-gray-400 leading-relaxed flex-shrink-0" data-source-stage-note>{{ t('detail.sourceProgressionPendingUnlock') }}</p>
            <p v-if="hasPendingOwnerStageUnlock" class="text-xs text-gray-400 leading-relaxed flex-shrink-0" data-stage-unlock-note>{{ t('detail.communityAwakeningSource') }}</p>
          </template>
          
          <template v-else>
            <div class="h-full flex items-center justify-center text-gray-600 text-xs font-bold uppercase tracking-widest py-16">
              {{ t("detail.noData") }}
            </div>
          </template>
        </div>

      </div>
    </transition>
      </template>
      <div v-else class="min-h-[620px]" aria-hidden="true"></div>
    </div>
  
    <!-- CHARACTER BUILD RECOMMENDATIONS -->
    <section v-if="skillsMediaReady" class="deferred-detail-section mb-16" aria-labelledby="build-recommendations-title">
      <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div class="flex items-center flex-1">
          <span id="build-recommendations-title" class="text-[#ffb300] font-bold text-xs tracking-widest uppercase">{{ t('detail.recommendationsLabel') }}</span>
          <div class="flex-grow h-px bg-gray-800 ml-4"></div>
        </div>

        <!-- TABS HEADER -->
        <div class="flex gap-2">
          <button
            @click="activeRecommendationTab = 'insignia'"
            class="px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all duration-200 border"
            :class="activeRecommendationTab === 'insignia' 
              ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50 shadow-[0_0_12px_rgba(6,182,212,0.25)]' 
              : 'bg-[#12131a] text-gray-400 border-gray-800 hover:text-white hover:border-gray-700'"
          >
            ◆ {{ t('detail.requiredInsignia') }}
          </button>
          <button
            @click="activeRecommendationTab = 'gear'"
            class="px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all duration-200 border"
            :class="activeRecommendationTab === 'gear' 
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-[0_0_12px_rgba(245,158,11,0.25)]' 
              : 'bg-[#12131a] text-gray-400 border-gray-800 hover:text-white hover:border-gray-700'"
          >
            ▦ {{ t('detail.recommendedGear') }}
          </button>
        </div>
      </div>

      <!-- TAB CONTENT -->
      <transition name="fade" mode="out-in">
        <article v-if="activeRecommendationTab === 'insignia'" key="insignia" class="group relative overflow-hidden rounded-2xl border border-gray-800 bg-[#0d0e14] p-6 transition-colors hover:border-cyan-500/40">
          <div class="absolute right-0 top-0 h-28 w-28 rounded-full bg-cyan-400/5 blur-2xl" aria-hidden="true"></div>
          <div class="relative flex items-start gap-4">
            <span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-xl text-cyan-300" aria-hidden="true">◆</span>
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-4">
                <h3 class="text-lg font-black text-white">{{ t('detail.requiredInsignia') }}</h3>
                <span class="inline-flex rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-amber-300">{{ t('detail.recommendationPending') }}</span>
              </div>
              <p class="mt-3 text-sm leading-relaxed text-gray-400">{{ t('detail.recommendationEmpty') }}</p>
              <RouterLink to="/insignias" class="mt-5 inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-cyan-300 transition-colors hover:text-white">
                {{ t('detail.browseInsignias') }} <span aria-hidden="true">→</span>
              </RouterLink>
            </div>
          </div>
        </article>

        <article v-else-if="activeRecommendationTab === 'gear'" key="gear" class="group relative overflow-hidden rounded-2xl border border-gray-800 bg-[#0d0e14] p-6 transition-colors hover:border-amber-500/40">
          <div class="absolute right-0 top-0 h-28 w-28 rounded-full bg-amber-400/5 blur-2xl" aria-hidden="true"></div>
          <div class="relative flex items-start gap-4">
            <span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-xl text-amber-300" aria-hidden="true">▦</span>
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-4">
                <h3 class="text-lg font-black text-white">{{ t('detail.recommendedGear') }}</h3>
                <span class="inline-flex rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-amber-300">{{ t('detail.recommendationPending') }}</span>
              </div>
              <p class="mt-3 text-sm leading-relaxed text-gray-400">{{ t('detail.recommendationEmpty') }}</p>
              <RouterLink to="/equipment" class="mt-5 inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-300 transition-colors hover:text-white">
                {{ t('detail.browseGear') }} <span aria-hidden="true">→</span>
              </RouterLink>
            </div>
          </div>
        </article>
      </transition>
    </section>
    <!-- EFFECT GLOSSARY -->
    <div class="deferred-detail-section mb-16" v-if="skillsMediaReady && chuThichHieuUng && chuThichHieuUng.length > 0">
      <div class="flex items-center mb-6">
        <span class="text-[color:var(--theme-color)] font-bold text-xs tracking-widest uppercase">{{ t("detail.effectsLabel") }}</span>
        <div class="flex-grow h-px bg-gray-800 ml-4"></div>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div
          v-for="effect in chuThichHieuUng"
          :key="effect.term"
          :id="effectAnchorId(effect.term)"
          class="bg-[#12131a] p-4 rounded-xl border border-gray-800 transition-colors duration-500"
        >
          <span class="text-[color:var(--theme-color)] font-bold mb-2 block">{{ effect.term }}</span>
          <span class="text-gray-400 text-sm leading-relaxed">{{ presentation.effectSummaries?.[locale]?.[effect.term] ?? effect.desc }}</span>
        </div>
      </div>
    </div>
    </template>
</main>
</template>

<style scoped>
/* Keep the standard skill header, but give an unresolved upgrade its own row on phones. */
@media (max-width: 639px) {
  .has-pending-upgrade { display:grid; grid-template-columns:3.5rem minmax(0,1fr) auto; align-items:center; }
  .has-pending-upgrade > div:first-child,
  .has-pending-upgrade > div:first-child > div:last-child { display:contents; }
  .has-pending-upgrade > div:first-child > div:first-child { grid-column:1; grid-row:1; }
  .has-pending-upgrade h3 { grid-column:2; grid-row:1; }
  .has-pending-upgrade > div:last-child { grid-column:3; grid-row:1; }
  .has-pending-upgrade [data-super-upgrade-pending] { grid-column:1 / -1; grid-row:2; width:auto; justify-self:start; }
}

.character-hero.has-character-background{background:var(--character-background);background-image:none}
.character-hero.has-character-background > .bg-gradient-to-r{background:linear-gradient(90deg,var(--character-background),rgba(0,0,0,.8),transparent)}
.deferred-detail-section {
  content-visibility: auto;
  contain-intrinsic-size: auto 720px;
}

.flash-highlight {
  animation: flash 1s ease-out;
}
@keyframes flash {
  0% { background-color: rgba(255, 179, 0, 0.5); }
  100% { background-color: transparent; }
}
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: #0b0c10;
  border-radius: 8px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #333;
  border-radius: 8px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #555;
}

.slide-left-enter-active,
.slide-left-leave-active,
.slide-right-enter-active,
.slide-right-leave-active,
.fade-enter-active,
.fade-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.slide-left-enter-from {
  opacity: 0;
  transform: translateX(30px);
}
.slide-left-leave-to {
  opacity: 0;
  transform: translateX(-30px);
}

.slide-right-enter-from {
  opacity: 0;
  transform: translateX(-30px);
}
.slide-right-leave-to {
  opacity: 0;
  transform: translateX(30px);
}

@keyframes detailFloat {
  0%, 100% {
    transform: translateY(0px) scale(1);
  }
  50% {
    transform: translateY(-15px) scale(1.015);
  }
}

.animate-detail-float {
  animation: detailFloat 4s ease-in-out infinite;
}
</style>
