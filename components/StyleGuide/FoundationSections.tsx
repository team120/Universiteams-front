import React from 'react'
import {
  Box,
  Code,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core'
import {
  IconAlertCircle,
  IconBell,
  IconBuilding,
  IconCheck,
  IconDots,
  IconDownload,
  IconFilter,
  IconFolder,
  IconHeart,
  IconHelp,
  IconHierarchy,
  IconInfoCircle,
  IconLogout,
  IconMail,
  IconMap,
  IconMenu2,
  IconMessage,
  IconMoon,
  IconPlus,
  IconSearch,
  IconSend,
  IconSettings,
  IconSun,
  IconUser,
  IconUsers,
  IconX,
} from '@tabler/icons-react'
import { darkTokens, density, lightTokens } from '../../src/app/tokens'
import { Section, Specimen } from './Section'

type TokenName = keyof typeof lightTokens

const Swatch = ({ name, value }: { name: TokenName; value: string }) => {
  const isShadow = name === 'shadow-pop'
  return (
    <Paper data-testid={`style-guide-swatch-${name}`} style={{ overflow: 'hidden' }}>
      <Box
        h={56}
        style={
          isShadow
            ? { background: 'var(--ut-surface)', boxShadow: `var(--ut-${name})` }
            : { background: `var(--ut-${name})`, borderBottom: '1px solid var(--ut-line)' }
        }
      />
      <Box p="sm">
        <Text size="xs" fw={600}>
          --ut-{name}
        </Text>
        <Text
          size="xs"
          c="dimmed"
          ff="monospace"
          style={{ overflowWrap: 'anywhere' }}
          data-testid="style-guide-swatch-value">
          {value}
        </Text>
      </Box>
    </Paper>
  )
}

const ColorSection = () => {
  const theme = useMantineTheme()
  const scheme = useComputedColorScheme('light')
  const tokens = scheme === 'dark' ? darkTokens : lightTokens
  const ink = theme.colors.ink
  return (
    <Section
      id="color"
      lead="Neutros cálidos (papel) más un acento azul tinta. Los colores de estado se usan solo para estados, nunca para decorar.">
      <Specimen caption="Tokens semánticos (cambian con el modo)">
        <SimpleGrid cols={{ base: 2, sm: 3, lg: 6 }} spacing="sm">
          {(Object.keys(tokens) as TokenName[]).map((name) => (
            <Swatch key={name} name={name} value={tokens[name]} />
          ))}
        </SimpleGrid>
      </Specimen>
      <Specimen caption={'Escala "ink" de Mantine (primaryColor) · tono 7 en claro, 6 en oscuro'}>
        <SimpleGrid cols={{ base: 5, md: 10 }} spacing={0} data-testid="style-guide-ink-scale">
          {ink.map((color, shade) => (
            <Box
              key={color}
              data-testid="style-guide-ink-shade"
              bg={`ink.${shade}`}
              c={shade < 4 ? 'ink.7' : 'white'}
              p="xs">
              <Text size="xs" fw={600}>
                {shade}
              </Text>
              <Text size="xs" ff="monospace">
                {color}
              </Text>
            </Box>
          ))}
        </SimpleGrid>
      </Specimen>
    </Section>
  )
}

const TYPE_SCALE: { name: string; spec: string; sample: React.ReactNode }[] = [
  {
    name: 'Título 1 · página',
    spec: 'Source Serif 4 600 · h1',
    sample: (
      <Text ff="heading" fz="h1" fw={600} lh={1.3}>
        Proyectos de investigación
      </Text>
    ),
  },
  {
    name: 'Título 2 · sección',
    spec: 'Source Serif 4 600 · h2',
    sample: (
      <Text ff="heading" fz="h2" fw={600} lh={1.3}>
        Actividad del equipo
      </Text>
    ),
  },
  {
    name: 'Título 3 · tarjeta',
    spec: 'Source Serif 4 600 · h3',
    sample: (
      <Text ff="heading" fz="h3" fw={600} lh={1.3}>
        Seguridad en redes industriales
      </Text>
    ),
  },
  {
    name: 'Título 4',
    spec: 'Source Serif 4 600 · h4',
    sample: (
      <Text ff="heading" fz="h4" fw={600} lh={1.3}>
        Acerca del proyecto
      </Text>
    ),
  },
  {
    name: 'Lectura · posts',
    spec: 'Source Serif 4 400 · lg',
    sample: (
      <Text ff="heading" size="lg">
        Terminamos de etiquetar el segundo lote de transacciones y el modelo ya supera al de
        referencia.
      </Text>
    ),
  },
  {
    name: 'Cuerpo · descripciones',
    spec: 'Inter 400 · md',
    sample: (
      <Text size="md">Modelos de clasificación sobre transacciones reales anonimizadas.</Text>
    ),
  },
  {
    name: 'Interfaz · controles',
    spec: 'Inter 500 · sm',
    sample: (
      <Text size="sm" fw={500}>
        Solicitar unirme · Exportar PDF · Ver todos
      </Text>
    ),
  },
  {
    name: 'Metadatos',
    spec: 'Inter 400 · xs',
    sample: (
      <Text size="xs" c="dimmed">
        Ingeniería en Sistemas · UTN · FRRo · 8 miembros
      </Text>
    ),
  },
  {
    name: 'Código',
    spec: 'Monospace · xs',
    sample: <Code>--ut-accent</Code>,
  },
]

const TypographySection = () => (
  <Section
    id="tipografia"
    lead="Dos familias, cargadas con next/font: Source Serif 4 para títulos y lectura, Inter para la interfaz. La interfaz usa 14 px, el cuerpo 15 px y la lectura larga 16,5 px.">
    <Specimen caption="Escala">
      <Stack gap={0}>
        {TYPE_SCALE.map(({ name, spec, sample }) => (
          <SimpleGrid
            key={name}
            data-testid="style-guide-type-row"
            cols={{ base: 1, sm: 2 }}
            spacing="xs"
            py="sm"
            style={{ borderBottom: '1px solid var(--ut-line)' }}>
            <Box>
              <Text size="xs" fw={600}>
                {name}
              </Text>
              <Code>{spec}</Code>
            </Box>
            {sample}
          </SimpleGrid>
        ))}
      </Stack>
    </Specimen>
  </Section>
)

const DENSITY_ROWS = [
  { name: 'Altura de controles', value: '36 px' },
  { name: 'Texto de interfaz', value: '14 px' },
  { name: 'Espacio entre ítems', value: density.gap.replace('px', ' px') },
  { name: 'Padding de tarjetas', value: density.cardPadding.replaceAll('px', ' px') },
  { name: 'Padding del contenido', value: density.mainPadding.replaceAll('px', ' px') },
  {
    name: 'Padding de la navegación',
    value: `${density.navItemPaddingY.replace('px', ' px')} vertical`,
  },
]

const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const
const RADIUS_USES: Record<(typeof SIZES)[number], string> = {
  xs: 'insignias',
  sm: 'chips de menú',
  md: 'botones, campos',
  lg: 'tarjetas',
  xl: 'diálogos',
}

const SpaceSection = () => {
  const theme = useMantineTheme()
  return (
    <Section
      id="espacio"
      lead="Grilla de 4 px. Esquinas suaves. Sin sombras en lo que está quieto: solo lo que flota (menús, diálogos, notificaciones) tiene sombra.">
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
        <Specimen caption="Espaciado">
          <Stack gap="xs">
            {SIZES.map((size) => (
              <Group key={size} gap="sm" wrap="nowrap" data-testid="style-guide-spacing-row">
                <Code w={64}>
                  {size} {theme.spacing[size]}
                </Code>
                <Box
                  h={12}
                  w={`calc(var(--mantine-spacing-${size}) * 4)`}
                  style={{
                    background: 'var(--ut-accent-soft)',
                    border: '1px solid var(--ut-accent-line)',
                    borderRadius: 'var(--mantine-radius-xs)',
                  }}
                />
              </Group>
            ))}
          </Stack>
        </Specimen>
        <Specimen caption="Densidad Cómoda">
          <Stack gap="xs">
            {DENSITY_ROWS.map(({ name, value }) => (
              <Group key={name} gap="sm" wrap="nowrap" data-testid="style-guide-density-row">
                <Code w={160}>{name}</Code>
                <Text size="sm">{value}</Text>
              </Group>
            ))}
          </Stack>
        </Specimen>
        <Specimen caption="Esquinas y elevación">
          <Group gap="md" align="flex-end">
            {SIZES.map((size) => (
              <Stack key={size} gap={4} align="center" data-testid="style-guide-radius">
                <Box
                  w={64}
                  h={48}
                  style={{
                    background: 'var(--ut-accent-soft)',
                    border: '1.5px solid var(--ut-accent)',
                    borderRadius: `var(--mantine-radius-${size})`,
                  }}
                />
                <Code>
                  {size} {theme.radius[size]}
                </Code>
                <Text size="xs" c="dimmed">
                  {RADIUS_USES[size]}
                </Text>
              </Stack>
            ))}
          </Group>
          <Group gap="md" mt="xl">
            <Paper p="md">
              <Text size="sm">Plano + línea</Text>
              <Code>tarjetas, paneles</Code>
            </Paper>
            <Paper p="md" withBorder={false} style={{ boxShadow: 'var(--ut-shadow-pop)' }}>
              <Text size="sm">Flotante</Text>
              <Code>menús, diálogos</Code>
            </Paper>
          </Group>
        </Specimen>
      </SimpleGrid>
    </Section>
  )
}

const ICONS = [
  ['search', IconSearch],
  ['heart', IconHeart],
  ['download', IconDownload],
  ['plus', IconPlus],
  ['x', IconX],
  ['check', IconCheck],
  ['alert-circle', IconAlertCircle],
  ['info-circle', IconInfoCircle],
  ['mail', IconMail],
  ['message', IconMessage],
  ['user', IconUser],
  ['users', IconUsers],
  ['bell', IconBell],
  ['filter', IconFilter],
  ['folder', IconFolder],
  ['send', IconSend],
  ['building', IconBuilding],
  ['map', IconMap],
  ['hierarchy', IconHierarchy],
  ['help', IconHelp],
  ['settings', IconSettings],
  ['logout', IconLogout],
  ['sun', IconSun],
  ['moon', IconMoon],
  ['menu-2', IconMenu2],
  ['dots', IconDots],
] as const

const IconsSection = () => (
  <Section
    id="iconos"
    lead="Tabler Icons (@tabler/icons-react), trazo 1,75, 16 px en controles y 20 px sueltos. Un ícono solo nunca lleva el significado: va con texto o con un nombre accesible.">
    <Specimen caption="Íconos en uso">
      <Group gap="lg">
        {ICONS.map(([name, Icon]) => (
          <Stack key={name} gap={4} align="center" w={72} data-testid="style-guide-icon">
            <Icon size={20} stroke={1.75} aria-hidden />
            <Text size="xs" c="dimmed" ff="monospace">
              {name}
            </Text>
          </Stack>
        ))}
      </Group>
    </Specimen>
  </Section>
)

const FoundationSections = () => (
  <>
    <ColorSection />
    <TypographySection />
    <SpaceSection />
    <IconsSection />
  </>
)

export default FoundationSections
