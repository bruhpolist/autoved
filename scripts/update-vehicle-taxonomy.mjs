#!/usr/bin/env node
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

const SOURCE_URL = 'https://raw.githubusercontent.com/gor3a/vehicle-makes-models/main/data/json/all.json'
const LICENSE_URL = 'https://raw.githubusercontent.com/gor3a/vehicle-makes-models/main/LICENSE-DATA'
const INDEX_OUTPUT_PATH = 'lib/data/vehicle-taxonomy.json'
const CHUNKS_OUTPUT_DIR = 'public/vehicle-taxonomy'
const LICENSE_OUTPUT_PATH = 'lib/data/vehicle-taxonomy-LICENSE-DATA.md'

const inputArg = process.argv.find((arg) => arg.startsWith('--input='))
const indexOutputArg = process.argv.find((arg) => arg.startsWith('--output='))
const chunksOutputArg = process.argv.find((arg) => arg.startsWith('--chunks='))
const licenseInputArg = process.argv.find((arg) => arg.startsWith('--license-input='))
const inputPath = inputArg?.slice('--input='.length)
const indexOutputPath = indexOutputArg?.slice('--output='.length) ?? INDEX_OUTPUT_PATH
const chunksOutputDir = chunksOutputArg?.slice('--chunks='.length) ?? CHUNKS_OUTPUT_DIR
const licenseInputPath = licenseInputArg?.slice('--license-input='.length)

const raw = inputPath
  ? await readFile(resolve(inputPath), 'utf8')
  : await fetchText(SOURCE_URL)
const sourceGroups = JSON.parse(raw)
const generatedAt = new Date().toISOString()
const source = {
  name: 'gor3a/vehicle-makes-models',
  url: 'https://github.com/gor3a/vehicle-makes-models',
  datasetUrl: SOURCE_URL,
  license: 'ODbL-1.0',
  generatedAt,
}

const chunks = []
for (const group of sourceGroups) {
  for (const rawMake of group.makes ?? []) {
    const makeName = cleanName(rawMake.name)
    if (!makeName) continue
    const makeId = uniqueId(chunks.map((item) => item.make.id), slugify(makeName) || group.group)
    const models = normalizeModels(rawMake.models ?? [], makeId)
    chunks.push({
      source,
      make: {
        id: makeId,
        group: group.group,
        name: makeName,
        models,
      },
    })
  }
}

chunks.sort((a, b) => a.make.name.localeCompare(b.make.name, 'en'))

const stats = chunks.reduce((acc, chunk) => {
  acc.models += chunk.make.models.length
  for (const model of chunk.make.models) {
    acc.generations += model.generations.length
    for (const generation of model.generations) {
      acc.engineVariants += generation.engines.length
    }
  }
  return acc
}, { makes: chunks.length, models: 0, generations: 0, engineVariants: 0 })

const index = {
  source,
  stats,
  makes: chunks.map((chunk) => ({
    id: chunk.make.id,
    group: chunk.make.group,
    name: chunk.make.name,
    modelCount: chunk.make.models.length,
  })),
}

await mkdir(dirname(resolve(indexOutputPath)), { recursive: true })
await writeFile(resolve(indexOutputPath), `${JSON.stringify(index, null, 2)}\n`)

await rm(resolve(chunksOutputDir), { recursive: true, force: true })
await mkdir(resolve(chunksOutputDir), { recursive: true })
for (const chunk of chunks) {
  await writeFile(resolve(chunksOutputDir, `${chunk.make.id}.json`), `${JSON.stringify(chunk, null, 2)}\n`)
}

const licenseText = licenseInputPath ? await readFile(resolve(licenseInputPath), 'utf8') : await fetchText(LICENSE_URL)
await writeFile(resolve(LICENSE_OUTPUT_PATH), licenseText.startsWith('#') ? licenseText : `# Upstream LICENSE-DATA\n\n${licenseText}`)

console.log(`Vehicle taxonomy index written to ${indexOutputPath}`)
console.log(`Vehicle taxonomy chunks written to ${chunksOutputDir}`)
console.log(`Counts: ${stats.makes} makes, ${stats.models} models, ${stats.generations} generations, ${stats.engineVariants} engine variants`)

function normalizeModels(rawModels, makeId) {
  const usedIds = []
  return rawModels
    .map((rawModel) => {
      const name = cleanName(rawModel.name)
      if (!name) return undefined
      const id = uniqueId(usedIds, `${makeId}-${slugify(name)}`)
      usedIds.push(id)
      const model = {
        id,
        makeId,
        name,
        ...years(rawModel.yearStart, rawModel.yearEnd),
        generations: normalizeGenerations(rawModel.generations ?? [], id),
      }
      return model
    })
    .filter(Boolean)
    .sort(byName)
}

function normalizeGenerations(rawGenerations, modelId) {
  const usedIds = []
  return rawGenerations
    .map((rawGeneration) => {
      const name = cleanName(rawGeneration.name) || 'Поколение'
      const id = uniqueId(usedIds, `${modelId}-${slugify(name)}`)
      usedIds.push(id)
      return {
        id,
        modelId,
        name,
        bodyType: cleanName(rawGeneration.bodyType) || undefined,
        ...years(rawGeneration.yearStart, rawGeneration.yearEnd),
        engines: normalizeEngines(rawGeneration.engines ?? [], id),
      }
    })
    .sort((a, b) => (b.yearStart ?? 0) - (a.yearStart ?? 0) || a.name.localeCompare(b.name, 'en'))
}

function normalizeEngines(rawEngines, generationId) {
  const usedKeys = new Set()
  const usedIds = []
  const engines = []
  for (const rawEngine of rawEngines) {
    const label = cleanName(rawEngine.label)
    if (!label) continue
    const engine = {
      id: '',
      generationId,
      label,
      fuelType: cleanName(rawEngine.fuelType) || undefined,
      cylinders: numberOrUndefined(rawEngine.cylinders),
      displacementCc: numberOrUndefined(rawEngine.displacementCc),
      powerHp: numberOrUndefined(rawEngine.powerHp),
      torqueNm: numberOrUndefined(rawEngine.torqueNm),
      transmission: cleanName(rawEngine.transmission) || undefined,
      drivetrain: cleanName(rawEngine.drivetrain) || undefined,
    }
    const key = [
      engine.label,
      engine.fuelType,
      engine.cylinders,
      engine.displacementCc,
      engine.powerHp,
      engine.torqueNm,
      engine.transmission,
      engine.drivetrain,
    ].map((value) => String(value ?? '').toLocaleLowerCase('en-US')).join('|')
    if (usedKeys.has(key)) continue
    usedKeys.add(key)
    engine.id = uniqueId(usedIds, `${generationId}-${slugify(label)}`)
    usedIds.push(engine.id)
    engines.push(engine)
  }
  return engines.sort((a, b) =>
    (a.fuelType ?? '').localeCompare(b.fuelType ?? '', 'en') ||
    (a.displacementCc ?? 0) - (b.displacementCc ?? 0) ||
    (a.powerHp ?? 0) - (b.powerHp ?? 0) ||
    (a.drivetrain ?? '').localeCompare(b.drivetrain ?? '', 'en') ||
    a.label.localeCompare(b.label, 'en')
  )
}

function years(start, end) {
  return {
    ...(numberOrUndefined(start) ? { yearStart: numberOrUndefined(start) } : {}),
    ...(numberOrUndefined(end) ? { yearEnd: numberOrUndefined(end) } : {}),
  }
}

function numberOrUndefined(value) {
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? number : undefined
}

function cleanName(value) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : ''
}

function byName(a, b) {
  return a.name.localeCompare(b.name, 'en')
}

function uniqueId(existing, baseId) {
  const used = new Set(existing)
  let candidate = baseId || 'item'
  if (!used.has(candidate)) return candidate
  let index = 2
  while (used.has(`${candidate}-${index}`)) index += 1
  return `${candidate}-${index}`
}

function slugify(value) {
  return cleanName(value)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('en-US')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

async function fetchText(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Failed to fetch ${url}: ${response.status}`)
  return response.text()
}
