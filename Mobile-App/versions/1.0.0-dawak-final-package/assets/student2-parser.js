(function (global) {
    'use strict';

    const SCHEMA_VERSION = 1;
    const MAX_TEXT_CHARS = 1000;
    const MAX_MEDICINES = 4;
    const MAX_DOSE_RECORDS = 20;
    const MAX_MEDICINE_UTF8_BYTES = 30;

    const GENERIC_DRUGS = new Set((
        'ibuprofen paracetamol aspirin amoxicillin metformin omeprazole pantoprazole ' +
        'esomeprazole ranitidine atorvastatin simvastatin amlodipine lisinopril losartan ' +
        'bisoprolol azithromycin ciprofloxacin doxycycline cephalexin diclofenac naproxen ' +
        'cetirizine loratadine prednisone hydrocortisone insulin warfarin clopidogrel oxycodone ' +
        'morphine tramadol codeine levothyroxine fluoxetine sertraline diazepam alprazolam salbutamol'
    ).split(' '));
    const BRAND_ALIASES = new Map([
        ['brufen', 'ibuprofen'], ['panadol', 'paracetamol'], ['nurofen', 'ibuprofen'],
        ['advil', 'ibuprofen'], ['tylenol', 'paracetamol'], ['calpol', 'paracetamol'],
        ['acetaminophen', 'paracetamol'], ['glucophage', 'metformin'], ['concor', 'bisoprolol'],
        ['voltaren', 'diclofenac'], ['cataflam', 'diclofenac'], ['ventolin', 'salbutamol'],
        ['zyrtec', 'cetirizine'], ['claritin', 'loratadine'], ['amoxil', 'amoxicillin'],
        ['augmentin', null]
    ]);
    const MULTI_WORD_BRANDS = new Map([['panadol extra', null]]);
    const DUMMY_DRUG_RE = /\b(?:medicine|medication|med|pill|tablet|capsule)\s+[a-z0-9]\b/gi;
    const WORD_RE = /\b[a-z][a-z0-9'-]*\b/gi;
    const AMPM_RE = /(?<![a-z0-9])(\d{1,2})(?:\s*:\s*(\d{1,2}))?\s*(a\.?m\.?|p\.?m\.?)(?![a-z])/gi;
    const CLOCK_RE = /(?<![\w])(\d{1,2}):(\d{1,2})(?!\d)/g;
    const BARE_RE = /\bat\s+(\d{1,2})\b(?!\s*(?:[:\d]|mg\b|ml\b|mcg\b|g\b))/gi;
    const DANGLING_TIME_RE = /\b(?:and|or|,)\s*(\d{1,2})\b(?!\s*[:\d])/gi;
    const FREQUENCY_RE = /\b(?:(once|twice|thrice|one|two|three|four|\d+)\s*(?:times?\s*)?(?:a|per|each)\s+day|(once|twice|thrice|one|two|three|four|\d+)\s+times?\s+daily|(once|twice|thrice)\s+daily)\b/gi;
    const NUM_WORDS = new Map([
        ['once', 1], ['twice', 2], ['thrice', 3], ['one', 1], ['two', 2],
        ['three', 3], ['four', 4]
    ]);
    const UNSUPPORTED = [
        ['conditional_instruction', /\b(?:if|unless|whenever|when|as\s+needed|prn|only\s+if)\b/i, 'Conditional dosing is outside the daily-clock-time MVP.'],
        ['food_instruction', /\b(?:before|after|with|without)\s+(?:meals?|food|eating|breakfast|lunch|dinner)\b|\bempty\s+stomach\b/i, 'Meal-related instructions are not supported.'],
        ['dose_not_supported', /\b\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|iu|units?)\b|\b(?:\d+|one|two|three|half)\s+(?:tablets?|pills?|capsules?|caps?)\b/i, 'Dose and tablet quantity are not parsed.'],
        ['repeat_not_supported', /\b(?:every\s+other\s+day|every\s+\d+\s+days?|alternate\s+days|weekly|monthly|once\s+(?:a|per)\s+week|twice\s+(?:a|per)\s+week|weekends?|weekdays?|biweekly)\b|\b(?:mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:rs(?:day)?)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\b/i, 'Only daily clock times are supported.'],
        ['duration_not_supported', /\bfor\s+(?:the\s+next\s+)?(?:\d+|one|two|three|four|five|six|seven|ten)\s+(?:days?|weeks?|months?)\b|\buntil\b/i, 'Treatment duration is not supported.'],
        ['interval_not_supported', /\bevery\s+\d+\s*(?:hours?|hrs?|h)\b/i, 'Please give explicit daily clock times rather than an interval.'],
        ['non_daily_date', /\b(?:today|tomorrow|tonight|yesterday|next\s+(?:week|month|day))\b|(?<![\d:])\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?\b/i, 'A specific or relative date is outside the daily-only MVP.'],
        ['negation_or_alternative', /\b(?:don't|dont|do\s+not|not|never|either|or|instead\s+of)\b/i, 'Negations and alternative medication choices need review.'],
        ['unspecified_change', /\b(?:as\s+(?:directed|prescribed)|skip|stop|avoid)\b/i, 'Unspecified schedule changes or omissions cannot be executed.']
    ];
    const FILLER_WORDS = new Set((
        'take at and an some please i need to my the a will want me remind reminder set add give can could would like you for ' +
        'daily every day each on also schedule medicines'
    ).split(' '));
    const FUZZY_EXCLUSIONS = new Set([
        'medicine', 'medication', 'tablet', 'capsule', 'please', 'everyday', 'morning',
        'evening', 'before', 'after', 'schedule', 'minutes', 'without', 'confirm',
        'confirmed', 'breakfast', 'tonight', 'tomorrow'
    ]);
    const DAILY_PHRASES = /\b(?:every\s*day|each\s*day|everyday|daily)\b/gi;
    let catalogPromise = null;
    let extraMedicineNames = new Set();
    let extraMedicineLabels = new Map();
    let catalogSize = 0;

    function findMatches(regex, text) {
        regex.lastIndex = 0;
        return [...text.matchAll(regex)];
    }

    function titleCase(value) {
        return value.replace(/\b[a-z]/gi, letter => letter.toUpperCase());
    }

    function registerCatalog(names) {
        for (const raw of names) {
            if (typeof raw !== 'string') continue;
            const label = raw.trim().split(/\s+/).join(' ');
            const normalized = label.toLowerCase();
            if (normalized.length < 4 || normalized.length > 30 ||
                !/^[a-z][a-z0-9'-]*(?: [a-z0-9'-]+){0,3}$/.test(normalized) ||
                FILLER_WORDS.has(normalized) ||
                normalized.split(' ').some(term =>
                    ['take', 'at', 'and', 'daily', 'dose', 'mg', 'ml', 'tablet', 'pill', 'capsule', 'please'].includes(term))) {
                continue;
            }
            extraMedicineNames.add(normalized);
            extraMedicineLabels.set(normalized, label);
        }
        catalogSize = extraMedicineNames.size;
        return catalogSize;
    }

    function loadCatalog() {
        if (!catalogPromise) {
            catalogPromise = fetch('medicine_catalog.json', { cache: 'no-store' }).then(async response => {
                if (!response.ok) throw new Error(`Bundled medicine catalogue could not be loaded (HTTP ${response.status}).`);
                const names = await response.json();
                if (!Array.isArray(names)) throw new Error('Bundled medicine catalogue is malformed.');
                const count = registerCatalog(names);
                if (count < 1200) throw new Error(`Bundled catalogue is incomplete; loaded ${count}.`);
                return { parser: 'student2_rule_based_offline_v5', catalogSize: count };
            }).catch(error => {
                catalogPromise = null;
                throw error;
            });
        }
        return catalogPromise;
    }

    function addIssue(result, code, message) {
        if (!result.issues.includes(code)) result.issues.push(code);
        if (!result.messages.includes(message)) result.messages.push(message);
    }

    function overlaps(spans, start, end) {
        return spans.some(([a, b]) => a < end && start < b);
    }

    function maskSpans(text, spans) {
        const chars = text.split('');
        for (const [start, end] of spans) {
            for (let index = start; index < end; index++) chars[index] = ' ';
        }
        return chars.join('');
    }

    function matchingBlocks(a, b) {
        const queue = [[0, a.length, 0, b.length]];
        const blocks = [];
        while (queue.length) {
            const [alo, ahi, blo, bhi] = queue.pop();
            const previous = new Map();
            let bestSize = 0;
            let bestA = alo;
            let bestB = blo;
            for (let i = alo; i < ahi; i++) {
                const current = new Map();
                for (let j = blo; j < bhi; j++) {
                    if (a[i] === b[j]) {
                        const size = (previous.get(j - 1) || 0) + 1;
                        current.set(j, size);
                        if (size > bestSize) {
                            bestSize = size;
                            bestA = i - size + 1;
                            bestB = j - size + 1;
                        }
                    }
                }
                previous.clear();
                for (const [key, value] of current) previous.set(key, value);
            }
            if (bestSize) {
                blocks.push([bestA, bestB, bestSize]);
                if (alo < bestA && blo < bestB) queue.push([alo, bestA, blo, bestB]);
                if (bestA + bestSize < ahi && bestB + bestSize < bhi) {
                    queue.push([bestA + bestSize, ahi, bestB + bestSize, bhi]);
                }
            }
        }
        blocks.sort((left, right) => left[0] - right[0] || left[1] - right[1]);
        const merged = [];
        for (const block of blocks) {
            const last = merged[merged.length - 1];
            if (last && last[0] + last[2] === block[0] && last[1] + last[2] === block[1]) {
                last[2] += block[2];
            } else {
                merged.push(block.slice());
            }
        }
        return merged;
    }

    function similarityRatio(left, right) {
        if (!left.length && !right.length) return 1;
        const matches = matchingBlocks(left, right).reduce((sum, block) => sum + block[2], 0);
        return (2 * matches) / (left.length + right.length);
    }

    function closestCatalogNames(word) {
        const names = new Map([...BRAND_ALIASES.keys(), ...GENERIC_DRUGS]
            .map(name => [name, titleCase(name)]));
        for (const [name, label] of extraMedicineLabels) names.set(name, label);
        const candidates = new Map();
        for (const [name, label] of names) {
            let score = 0;
            for (const token of name.split(' ')) {
                if (token.length < 5 || Math.abs(token.length - word.length) * 2 > token.length + word.length) continue;
                score = Math.max(score, similarityRatio(token, word));
            }
            if (score >= 0.78) candidates.set(name, { name: label, score });
        }
        return [...candidates.values()]
            .sort((left, right) => right.score - left.score || left.name.localeCompare(right.name))
            .slice(0, 5)
            .map(candidate => candidate.name);
    }

    function findMedicines(text, includeSuggestions = true) {
        const names = [];
        const uncertain = [];
        const spans = [];
        const add = (name, start, end, genericName = null) => {
            names.push({ medicine: name, generic_name: genericName, start, end });
            spans.push([start, end]);
        };

        const multiBrands = [...MULTI_WORD_BRANDS.entries()].sort((a, b) => b[0].length - a[0].length);
        for (const [literal, generic] of multiBrands) {
            const pattern = new RegExp(`(?<![a-z0-9])${literal.split(' ').map(part =>
                part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+')}(?![a-z0-9])`, 'gi');
            for (const match of findMatches(pattern, text)) {
                if (!overlaps(spans, match.index, match.index + match[0].length)) {
                    add(titleCase(literal), match.index, match.index + match[0].length,
                        generic ? titleCase(generic) : null);
                }
            }
        }

        for (const match of findMatches(DUMMY_DRUG_RE, text)) {
            if (overlaps(spans, match.index, match.index + match[0].length)) continue;
            const tokens = match[0].split(/\s+/);
            add(`${titleCase(tokens[0])} ${tokens[tokens.length - 1].toUpperCase()}`,
                match.index, match.index + match[0].length);
        }

        const wordMatches = findMatches(WORD_RE, text);
        if (extraMedicineNames.size) {
            for (const count of [4, 3, 2]) {
                for (let index = 0; index <= wordMatches.length - count; index++) {
                    const selected = wordMatches.slice(index, index + count);
                    if (selected.some((word, offset) => offset > 0 &&
                        text.slice(selected[offset - 1].index + selected[offset - 1][0].length, word.index).trim())) continue;
                    const phrase = selected.map(word => word[0].toLowerCase()).join(' ');
                    const start = selected[0].index;
                    const end = selected[selected.length - 1].index + selected[selected.length - 1][0].length;
                    if (extraMedicineNames.has(phrase) && !overlaps(spans, start, end)) {
                        add(extraMedicineLabels.get(phrase) || titleCase(phrase), start, end);
                    }
                }
            }
        }

        for (const match of wordMatches) {
            const start = match.index;
            const end = start + match[0].length;
            if (overlaps(spans, start, end)) continue;
            const word = match[0].toLowerCase();
            if (GENERIC_DRUGS.has(word)) {
                add(titleCase(word), start, end);
            } else if (BRAND_ALIASES.has(word)) {
                const generic = BRAND_ALIASES.get(word);
                add(titleCase(word), start, end, generic ? titleCase(generic) : null);
            } else if (extraMedicineNames.has(word)) {
                add(extraMedicineLabels.get(word) || titleCase(word), start, end);
            } else if (includeSuggestions && word.length >= 6 && !FILLER_WORDS.has(word) && !FUZZY_EXCLUSIONS.has(word)) {
                const candidates = closestCatalogNames(word);
                if (candidates.length) uncertain.push({ original: match[0], candidates });
            }
        }
        names.sort((left, right) => left.start - right.start);
        return { names, uncertain };
    }

    function findTimes(text) {
        const found = [];
        const issues = [];
        const spans = [];
        for (const match of findMatches(AMPM_RE, text)) {
            const hour = Number(match[1]);
            const minute = Number(match[2] || 0);
            if (hour < 1 || hour > 12 || minute < 0 || minute > 59) {
                issues.push(['invalid_time', `Invalid time: '${match[0]}'`]);
            } else {
                const period = match[3].replace(/\./g, '').toLowerCase();
                const normalizedHour = hour % 12 + (period === 'pm' ? 12 : 0);
                found.push(`${String(normalizedHour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`);
            }
            spans.push([match.index, match.index + match[0].length]);
        }
        let remaining = maskSpans(text, spans);
        for (const match of findMatches(CLOCK_RE, remaining)) {
            const rawHour = match[1];
            const rawMinute = match[2];
            const hour = Number(rawHour);
            const minute = Number(rawMinute);
            if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || rawMinute.length !== 2) {
                issues.push(['invalid_time', `Invalid time: '${match[0]}'`]);
            } else if (rawHour.length !== 2) {
                issues.push(['ambiguous_am_pm', `'${match[0]}' is not HH:MM; use '08:00' or '8 AM/PM'.`]);
            } else {
                found.push(`${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`);
            }
            spans.push([match.index, match.index + match[0].length]);
        }
        remaining = maskSpans(text, spans);
        for (const match of findMatches(BARE_RE, remaining)) {
            issues.push(['ambiguous_am_pm', `'at ${match[1]}' needs AM/PM or HH:MM.`]);
            spans.push([match.index, match.index + match[0].length]);
        }
        remaining = maskSpans(text, spans);
        for (const match of findMatches(DANGLING_TIME_RE, remaining)) {
            issues.push(['ambiguous_am_pm', `Unqualified hour '${match[1]}' needs AM/PM.`]);
        }
        return { times: found, issues };
    }

    function unparsedTokens(segment) {
        let work = segment;
        const recognized = findMedicines(segment, false).names;
        if (recognized.length) work = maskSpans(work, recognized.map(item => [item.start, item.end]));
        work = maskSpans(work, findMatches(AMPM_RE, work).map(match => [match.index, match.index + match[0].length]));
        work = maskSpans(work, findMatches(CLOCK_RE, work).map(match => [match.index, match.index + match[0].length]));
        work = maskSpans(work, findMatches(FREQUENCY_RE, work).map(match => [match.index, match.index + match[0].length]));
        work = maskSpans(work, findMatches(DAILY_PHRASES, work).map(match => [match.index, match.index + match[0].length]));
        const tokens = work.match(/[a-z]+|\d+/gi) || [];
        return [...new Set(tokens.map(token => token.toLowerCase())
            .filter(token => !FILLER_WORDS.has(token)))].sort();
    }

    function parseFrequency(text) {
        const counts = [];
        for (const match of findMatches(FREQUENCY_RE, text)) {
            const token = (match[1] || match[2] || match[3]).toLowerCase();
            counts.push(NUM_WORDS.get(token) || (/\d+/.test(token) ? Number(token) : 0));
        }
        return {
            count: counts.length ? counts[0] : null,
            conflict: new Set(counts).size > 1
        };
    }

    function utf8Length(value) {
        return new TextEncoder().encode(value).length;
    }

    function parseSchedule(input, confirmed) {
        const result = {
            schema_version: SCHEMA_VERSION,
            status: 'needs_review',
            schedule: [],
            suggestions: [],
            issues: [],
            messages: []
        };
        if (confirmed !== true) {
            result.status = 'not_confirmed';
            addIssue(result, 'not_confirmed', 'Patient must confirm the recognized text before parsing.');
            return result;
        }
        if (typeof input !== 'string' || !input.trim()) {
            addIssue(result, 'empty_text', 'Enter a medicine name and explicit clock time.');
            return result;
        }
        if (Array.from(input).length > MAX_TEXT_CHARS) {
            addIssue(result, 'text_too_long', `Maximum text length is ${MAX_TEXT_CHARS} characters.`);
            return result;
        }
        const text = input.replace(/\s+/g, ' ').trim();
        const { names: medicines, uncertain } = findMedicines(text);
        result.suggestions = uncertain.filter((item, index, list) =>
            list.findIndex(candidate => candidate.original.toLowerCase() === item.original.toLowerCase()) === index);
        result.suggestions.forEach(item => addIssue(result, 'uncertain_medicine',
            `'${item.original}' may be a medicine-name typo. Choose a catalogue suggestion or edit the text; no automatic correction was made.`));
        if (!medicines.length) {
            addIssue(result, 'missing_medicine', 'No exact medicine-name match was found. Choose a suggestion or edit the text to a known name.');
            return result;
        }
        if (new Set(medicines.map(item => item.medicine)).size > MAX_MEDICINES) {
            addIssue(result, 'too_many_medicines', `Maximum ${MAX_MEDICINES} different medicines / occupied slots.`);
        }
        if (medicines.length > 1) {
            const prefix = text.slice(0, medicines[0].start);
            const prefixTimes = findTimes(prefix);
            if (prefixTimes.times.length || prefixTimes.issues.length) {
                addIssue(result, 'ambiguous_assignment', 'Clock time before multiple medicines; unclear assignment.');
            }
        }

        const merged = new Map();
        const displayDetails = new Map();
        const frequencyConstraints = new Map();
        let unsupportedFound = false;
        medicines.forEach((item, index) => {
            const segmentEnd = index + 1 < medicines.length ? medicines[index + 1].start : text.length;
            const segment = medicines.length > 1 ? text.slice(item.start, segmentEnd) : text;
            const medicine = item.medicine;
            if (!merged.has(medicine)) merged.set(medicine, new Set());
            displayDetails.set(medicine, item.generic_name);
            for (const [code, pattern, explanation] of UNSUPPORTED) {
                if (pattern.test(segment)) {
                    addIssue(result, code, `${medicine}: ${explanation}`);
                    unsupportedFound = true;
                }
            }
            const extras = unparsedTokens(segment);
            if (extras.length && !unsupportedFound) {
                addIssue(result, 'unparsed_qualifier',
                    `${medicine}: unrecognized part(s) ${extras.join(', ')}; rephrase with clock times.`);
            }
            const { times, issues } = findTimes(segment);
            issues.forEach(([code, message]) => addIssue(result, code, `${medicine}: ${message}`));
            if (!times.length && !issues.length) addIssue(result, 'missing_time', `${medicine}: supply an explicit clock time.`);
            if (times.length !== new Set(times).size) addIssue(result, 'duplicate_time', `${medicine}: duplicate time in the same instruction.`);
            const knownTimes = merged.get(medicine);
            if (times.some(time => knownTimes.has(time))) addIssue(result, 'duplicate_time', `${medicine}: repeated schedule time.`);
            times.forEach(time => knownTimes.add(time));
            const frequency = parseFrequency(segment);
            if (frequency.count !== null) {
                if (!frequencyConstraints.has(medicine)) frequencyConstraints.set(medicine, new Set());
                frequencyConstraints.get(medicine).add(frequency.count);
                if (frequency.count < 1 || frequency.count > MAX_DOSE_RECORDS) {
                    addIssue(result, 'invalid_frequency', `${medicine}: unsupported daily frequency.`);
                }
            }
            if (frequency.conflict) addIssue(result, 'frequency_conflict', `${medicine}: contradictory daily counts.`);
        });

        for (const [medicine, expectedValues] of frequencyConstraints) {
            if (expectedValues.size > 1) {
                addIssue(result, 'frequency_conflict', `${medicine}: conflicting stated frequencies.`);
            } else if (merged.get(medicine).size !== [...expectedValues][0]) {
                addIssue(result, 'frequency_time_mismatch', `${medicine}: stated count does not match explicit times.`);
            }
        }
        const doseCount = [...merged.values()].reduce((sum, times) => sum + times.size, 0);
        if (doseCount > MAX_DOSE_RECORDS) {
            addIssue(result, 'too_many_doses', `Maximum ${MAX_DOSE_RECORDS} dose records in the daily schedule.`);
        }

        const ingredientNames = new Map();
        for (const [medicine, generic] of displayDetails) {
            const ingredient = (generic || medicine).toLowerCase();
            if (!ingredientNames.has(ingredient)) ingredientNames.set(ingredient, new Set());
            ingredientNames.get(ingredient).add(medicine);
        }
        for (const medicineSet of ingredientNames.values()) {
            if (medicineSet.size > 1) {
                const sorted = [...medicineSet].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
                addIssue(result, 'possible_duplicate_ingredient',
                    `Potentially overlapping medicine names: ${sorted.join(', ')}. Review with user.`);
            }
        }
        if (/(?:\band\b|\bat\b|,|;|\bor\b)\s*[.!?]*$/i.test(text)) {
            addIssue(result, 'incomplete_instruction', 'Instruction ends with an unfinished connector or time expression.');
        }
        for (const medicine of merged.keys()) {
            if (utf8Length(medicine) > MAX_MEDICINE_UTF8_BYTES) {
                addIssue(result, 'medicine_name_too_long', `${medicine}: exceeds device name byte limit.`);
            }
        }

        if (unsupportedFound) {
            result.status = 'unsupported';
        } else if (result.issues.length) {
            result.status = 'needs_review';
        } else {
            result.status = 'ok';
            result.schedule = [...merged.entries()].map(([medicine, times]) => ({
                medicine,
                times: [...times].sort(),
                repeat: 'daily'
            }));
            result.medicine_details = [...displayDetails.entries()].map(([medicine, generic_name]) => ({
                medicine,
                generic_name
            }));
        }
        return result;
    }

    function buildDeviceContract(parsed, slots, version) {
        if (!parsed || parsed.status !== 'ok') throw new Error('Only a complete, valid parser result can be built.');
        const items = parsed.schedule;
        if (!Array.isArray(items) || items.length < 1 || items.length > MAX_MEDICINES) {
            throw new Error('A schedule must contain 1 to 4 medicines.');
        }
        if (!Array.isArray(slots) || slots.length !== items.length) {
            throw new Error('Choose exactly one compartment per medicine, in the displayed order.');
        }
        if (!Number.isInteger(version) || version < 0 || version > 2147483647) {
            throw new Error('Schedule version must fit the ESP32 signed 32-bit integer field.');
        }
        const slotOwners = new Map();
        const seen = new Set();
        const doses = {};
        for (let index = 0; index < items.length; index++) {
            const item = items[index];
            const medicine = item.medicine;
            const slot = slots[index];
            if (typeof medicine !== 'string' || !medicine.trim() ||
                utf8Length(medicine.trim()) > MAX_MEDICINE_UTF8_BYTES) {
                throw new Error('Medicine names must contain 1 to 30 UTF-8 bytes.');
            }
            if (item.repeat !== 'daily') throw new Error('Only explicit daily schedules are supported.');
            if (!Number.isInteger(slot) || slot < 1 || slot > 4) {
                throw new Error('Each compartment must be a whole number from 1 to 4.');
            }
            if (slotOwners.has(slot) && slotOwners.get(slot) !== medicine.toLowerCase()) {
                throw new Error(`Compartment ${slot} is already assigned to another medicine.`);
            }
            slotOwners.set(slot, medicine.toLowerCase());
            if (!Array.isArray(item.times) || !item.times.length) throw new Error('Every medicine must have explicit times.');
            for (const time of item.times) {
                if (typeof time !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) {
                    throw new Error('Every time must use HH:MM in the 24-hour clock.');
                }
                const key = `${medicine.toLowerCase()}\u0000${time}`;
                if (seen.has(key)) continue;
                seen.add(key);
                if (Object.keys(doses).length >= MAX_DOSE_RECORDS) {
                    throw new Error('Maximum daily dose-time count is 20.');
                }
                const doseId = `d${Object.keys(doses).length + 1}`;
                doses[doseId] = { medicine: medicine.trim(), time, compartment: slot, enabled: true };
            }
        }
        return { version, doses };
    }

    function customLabel(value) {
        const label = String(value || '').trim().replace(/\s+/g, ' ');
        const normalized = label.toLowerCase();
        if (label.length < 4 || utf8Length(label) > MAX_MEDICINE_UTF8_BYTES ||
            !/^[a-z][a-z0-9'-]*(?: [a-z0-9'-]+){0,3}$/i.test(label) ||
            normalized.split(' ').some(term => FILLER_WORDS.has(term) || FUZZY_EXCLUSIONS.has(term) || /^(am|pm|dose|mg|ml|mcg|iu|units?|g|tablets?|pills?|capsules?|caps?|once|twice|thrice)$/.test(term)) ||
            UNSUPPORTED.some(([, pattern]) => pattern.test(label)) || /^\d/.test(label))
            throw new Error('Enter only the exact English medicine name (4–30 characters, up to four words), not a time, quantity or instruction.');
        return label;
    }
    function hasMedicine(value) {
        const name = String(value).trim().toLowerCase();
        return extraMedicineNames.has(name) || GENERIC_DRUGS.has(name) || BRAND_ALIASES.has(name) || MULTI_WORD_BRANDS.has(name);
    }
    function addCustomMedicine(value) {
        const label = customLabel(value);
        if (hasMedicine(label)) return label;
        const before = catalogSize;
        registerCatalog([label]);
        if (catalogSize !== before + 1) throw new Error('This name is not supported by the current parser.');
        return label;
    }
    global.Student2Parser = {
        implementation: 'student2_rule_based_offline_v5',
        loadCatalog,
        customLabel, hasMedicine, addCustomMedicine,
        parseSchedule,
        buildDeviceContract,
        get catalogSize() { return catalogSize; }
    };
})(window);
