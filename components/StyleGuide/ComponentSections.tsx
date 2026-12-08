import React, { useState } from 'react'
import {
  ActionIcon,
  Avatar,
  Badge,
  Button,
  Checkbox,
  Group,
  Input,
  MultiSelect,
  Pagination,
  SegmentedControl,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Tabs,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core'
import { IconDownload, IconHeart, IconPlus } from '@tabler/icons-react'
import { Section, Specimen } from './Section'

const ButtonsSection = () => (
  <Section
    id="botones"
    lead="Una sola acción principal por pantalla o tarjeta. Los destructivos piden confirmación.">
    <Specimen caption="Variantes">
      <Group gap="sm">
        <Button>Solicitar unirme</Button>
        <Button variant="default">Exportar PDF</Button>
        <Button variant="subtle">Ver todos</Button>
        <Button color="red">Eliminar proyecto</Button>
        <Button leftSection={<IconPlus size={16} />}>Nuevo proyecto</Button>
        <ActionIcon variant="default" aria-label="Agregar a favoritos">
          <IconHeart size={16} stroke={1.75} />
        </ActionIcon>
        <ActionIcon variant="default" aria-label="Descargar PDF">
          <IconDownload size={16} stroke={1.75} />
        </ActionIcon>
      </Group>
    </Specimen>
    <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
      <Specimen caption="Tamaños">
        <Group gap="sm">
          <Button size="xs">Chico · 26</Button>
          <Button>Mediano · 32</Button>
          <Button size="lg">Grande · 38</Button>
        </Group>
        <Text size="xs" c="dimmed" mt="sm">
          Grande solo en la portada y en formularios de cuenta.
        </Text>
      </Specimen>
      <Specimen caption="Estados">
        <Group gap="sm">
          <Button disabled>Deshabilitado</Button>
          <Button loading>Enviar solicitud</Button>
        </Group>
      </Specimen>
    </SimpleGrid>
  </Section>
)

const FormsSection = () => (
  <Section
    id="formularios"
    lead="Etiqueta arriba, ayuda debajo, error en rojo con texto. El error aparece al salir del campo o al enviar, nunca mientras se escribe.">
    <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
      <Specimen caption="Campos">
        <Stack gap="md">
          <TextInput
            label="Nombre del proyecto"
            withAsterisk
            placeholder="Ej.: Monitoreo de la calidad del agua"
            description="Entre 5 y 150 caracteres."
          />
          <TextInput
            label="Email"
            withAsterisk
            defaultValue="juan.rizzo@"
            error="Ingresa un email válido."
          />
          <MultiSelect
            label="Intereses"
            placeholder="Buscar intereses…"
            data={['Data Science', 'IoT', 'IT Security', 'Machine Learning']}
            defaultValue={['Data Science', 'IoT']}
            searchable
          />
          <Select
            label="Departamento"
            data={['Ingeniería en Sistemas', 'Ingeniería Química', 'Ingeniería Electrónica']}
            defaultValue="Ingeniería en Sistemas"
          />
          <TextInput label="Web" disabled defaultValue="No disponible" />
        </Stack>
      </Specimen>
      <Specimen caption="Texto largo, opciones">
        <Stack gap="md">
          <Textarea
            label="Mensaje para el equipo"
            placeholder="Cuéntales por qué te interesa el proyecto…"
            description="Opcional. Lo ven el líder y los administradores."
          />
          <Checkbox label="Mostrar proyectos descontinuados" defaultChecked />
          <Checkbox label="Acepto los términos y condiciones" />
          <Switch label="Recibir un email por cada solicitud nueva" defaultChecked />
          <Input.Wrapper label="Tipo" labelElement="div">
            <div>
              <SegmentedControl data={['Formal', 'Informal']} defaultValue="Formal" />
            </div>
          </Input.Wrapper>
        </Stack>
      </Specimen>
    </SimpleGrid>
  </Section>
)

const BadgesSection = () => (
  <Section
    id="insignias"
    lead="Insignias para el tipo de proyecto, colores solo para estados, avatares con iniciales hasta que haya foto de perfil.">
    <SimpleGrid cols={{ base: 1, md: 3 }} spacing="lg">
      <Specimen caption="Tipo de proyecto">
        <Group gap="xs">
          <Badge color="ink" variant="light">
            Formal
          </Badge>
          <Badge>Informal</Badge>
          <Badge color="red">Descontinuado</Badge>
        </Group>
      </Specimen>
      <Specimen caption="Estado de una solicitud">
        <Group gap="xs">
          <Badge color="yellow" variant="light">
            Pendiente
          </Badge>
          <Badge color="green" variant="light">
            Aceptada
          </Badge>
          <Badge color="red" variant="light">
            Rechazada
          </Badge>
        </Group>
      </Specimen>
      <Specimen caption="Roles">
        <Group gap="xs">
          <Badge>Líder</Badge>
          <Badge>Administrador</Badge>
          <Badge>Miembro</Badge>
        </Group>
      </Specimen>
    </SimpleGrid>
    <Specimen caption="Avatares · iniciales hasta que haya foto de perfil">
      <Group gap="lg">
        <Avatar size="sm" name="Juan Rizzo" />
        <Avatar name="Juan Rizzo" />
        <Avatar size="lg" name="Camila Villa" />
        <Avatar size="xl" name="Lucia Brignoni" />
        <Avatar.Group>
          <Avatar name="Camila Villa" />
          <Avatar name="Martín Gómez" />
          <Avatar name="Juan Rizzo" />
          <Avatar>+5</Avatar>
        </Avatar.Group>
      </Group>
    </Specimen>
  </Section>
)

const TabsSection = () => (
  <Section
    id="pestanas"
    lead="Pestañas para secciones de una misma página; segmentos para alternar una vista o un valor.">
    <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
      <Specimen caption="Pestañas">
        <Tabs defaultValue="miembros">
          <Tabs.List>
            <Tabs.Tab value="miembros">Miembros (8)</Tabs.Tab>
            <Tabs.Tab value="solicitudes">Solicitudes (3)</Tabs.Tab>
            <Tabs.Tab value="invitaciones">Invitaciones</Tabs.Tab>
          </Tabs.List>
        </Tabs>
      </Specimen>
      <Specimen caption="Segmentos">
        <SegmentedControl
          data={['Más recientes', 'Más populares', 'A–Z']}
          defaultValue="Más recientes"
        />
      </Specimen>
    </SimpleGrid>
  </Section>
)

const TOTAL = 128
const PAGE_SIZE = 10

const PaginationSection = () => {
  const [page, setPage] = useState(1)
  const from = (page - 1) * PAGE_SIZE + 1
  const to = Math.min(page * PAGE_SIZE, TOTAL)
  return (
    <Section id="paginacion" lead="El total siempre visible, y la página actual marcada.">
      <Specimen caption="Paginación">
        <Group justify="space-between" gap="md">
          <Text c="dimmed">
            Mostrando {from}–{to} de {TOTAL}
          </Text>
          <Pagination total={Math.ceil(TOTAL / PAGE_SIZE)} value={page} onChange={setPage} />
        </Group>
      </Specimen>
    </Section>
  )
}

const ComponentSections = () => (
  <>
    <ButtonsSection />
    <FormsSection />
    <BadgesSection />
    <TabsSection />
    <PaginationSection />
  </>
)

export default ComponentSections
