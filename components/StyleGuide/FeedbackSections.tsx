import React from 'react'
import {
  ActionIcon,
  Alert,
  Button,
  Group,
  Modal,
  Paper,
  SimpleGrid,
  Skeleton,
  Table,
  Text,
  TextInput,
  VisuallyHidden,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { notifications } from '@mantine/notifications'
import {
  IconAlertCircle,
  IconCheck,
  IconFilter,
  IconMail,
  IconMessage,
  IconPencil,
  IconPlus,
  IconSearch,
  IconTrash,
  IconX,
} from '@tabler/icons-react'
import EmptyState from '../Common/EmptyState/EmptyState'
import ErrorState from '../Common/ErrorState/ErrorState'
import { Section, Specimen } from './Section'

const showSuccess = () =>
  notifications.show({
    title: 'Solicitud enviada',
    message: 'Te avisamos cuando el equipo responda.',
    color: 'green',
    icon: <IconCheck size={18} />,
  })

const showError = () =>
  notifications.show({
    title: 'No pudimos enviar la solicitud',
    message: 'Vuelve a intentarlo en unos minutos.',
    color: 'red',
    icon: <IconX size={18} />,
  })

const AlertsSection = () => (
  <Section
    id="avisos"
    lead="Avisos dentro de la página para lo que sigue siendo cierto; notificaciones que se van solas para el resultado de una acción.">
    <Specimen caption="Avisos">
      <Alert
        color="yellow"
        icon={<IconMail size={20} />}
        title="Verifica tu email para unirte a proyectos.">
        <Group justify="space-between" gap="sm">
          <Text size="sm">Te enviamos un enlace a juan.rizzo@example.com.</Text>
          <Button variant="default" size="xs">
            Reenviar email
          </Button>
        </Group>
      </Alert>
      <Alert
        color="red"
        icon={<IconAlertCircle size={20} />}
        title="No pudimos guardar el proyecto."
        mt="md">
        Revisa tu conexión y vuelve a intentarlo.
      </Alert>
    </Specimen>
    <Specimen caption="Notificaciones · pruébalas">
      <Group gap="sm">
        <Button variant="default" onClick={showSuccess}>
          Notificación de éxito
        </Button>
        <Button variant="default" onClick={showError}>
          Notificación de error
        </Button>
      </Group>
    </Specimen>
  </Section>
)

const DialogsSection = () => {
  const [opened, { open, close }] = useDisclosure(false)
  return (
    <Section
      id="dialogos"
      lead="Un diálogo para confirmar lo que no se deshace. Se cierra con Cancelar, con un clic afuera o con Escape.">
      <Specimen caption="Confirmación · pruébala">
        <Button color="red" onClick={open}>
          Eliminar proyecto…
        </Button>
      </Specimen>
      <Modal opened={opened} onClose={close} title="¿Eliminar el proyecto?">
        <Text size="sm">
          Se eliminan &quot;Detección temprana de fraude en pagos electrónicos&quot;, sus 12
          publicaciones y sus comentarios. Esta acción no se puede deshacer.
        </Text>
        <Group justify="flex-end" gap="sm" mt="lg">
          <Button variant="default" onClick={close}>
            Cancelar
          </Button>
          <Button color="red" onClick={close}>
            Eliminar
          </Button>
        </Group>
      </Modal>
    </Section>
  )
}

const StatesSection = () => (
  <Section
    id="estados"
    lead="Cada lista tiene sus estados diseñados. Un estado vacío dice qué pasó y ofrece el paso siguiente.">
    <SimpleGrid cols={{ base: 1, md: 3 }} spacing="lg">
      <Paper>
        <EmptyState
          titleOrder={3}
          icon={<IconFilter size={28} stroke={1.5} />}
          title="Sin resultados"
          description="No hay proyectos con esos filtros."
          action={<Button variant="default">Limpiar filtros</Button>}
        />
      </Paper>
      <Paper>
        <EmptyState
          titleOrder={3}
          icon={<IconMessage size={28} stroke={1.5} />}
          title="Todavía no hay publicaciones"
          description="Comparte el primer avance del proyecto con tu equipo."
          action={<Button>Escribir un post</Button>}
        />
      </Paper>
      <Paper>
        <ErrorState
          titleOrder={3}
          description="No pudimos cargar los proyectos."
          onRetry={() => undefined}
        />
      </Paper>
    </SimpleGrid>
    <Specimen caption="Cargando">
      <Skeleton height={20} width="70%" />
      <Skeleton height={12} width="40%" mt="sm" />
      <Skeleton height={12} width="90%" mt="md" />
      <Skeleton height={12} width="80%" mt="xs" />
    </Specimen>
  </Section>
)

const REGIONALS = [
  { name: 'Facultad Regional Buenos Aires', acronym: 'FRBA', departments: 14, projects: 52 },
  { name: 'Facultad Regional Córdoba', acronym: 'FRC', departments: 11, projects: 31 },
  { name: 'Facultad Regional Rosario', acronym: 'FRRo', departments: 9, projects: 38 },
  { name: 'Facultad Regional Santa Fe', acronym: 'FRSF', departments: 7, projects: 7 },
]

const TableSection = () => (
  <Section
    id="tabla"
    lead="Para el catálogo (instituciones, regionales, departamentos). Densa, con encabezado hundido, números alineados a la derecha y acciones al final de la fila.">
    <Paper style={{ overflow: 'hidden' }}>
      <Group
        justify="space-between"
        gap="sm"
        p="md"
        style={{ borderBottom: '1px solid var(--ut-line)' }}>
        <TextInput
          aria-label="Filtrar regionales"
          placeholder="Filtrar regionales…"
          leftSection={<IconSearch size={16} />}
          maw={280}
          style={{ flex: 1 }}
        />
        <Button size="xs" leftSection={<IconPlus size={16} />}>
          Nueva regional
        </Button>
      </Group>
      <Table.ScrollContainer minWidth={640}>
        <Table>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Nombre</Table.Th>
              <Table.Th>Abreviatura</Table.Th>
              <Table.Th>Institución</Table.Th>
              <Table.Th ta="right">Departamentos</Table.Th>
              <Table.Th ta="right">Proyectos</Table.Th>
              <Table.Th>
                <VisuallyHidden>Acciones</VisuallyHidden>
              </Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {REGIONALS.map((row) => (
              <Table.Tr key={row.acronym} data-testid="style-guide-table-row">
                <Table.Td data-testid="style-guide-table-name">{row.name}</Table.Td>
                <Table.Td data-testid="style-guide-table-acronym">{row.acronym}</Table.Td>
                <Table.Td data-testid="style-guide-table-institution">UTN</Table.Td>
                <Table.Td ta="right" data-testid="style-guide-table-departments">
                  {row.departments}
                </Table.Td>
                <Table.Td ta="right" data-testid="style-guide-table-projects">
                  {row.projects}
                </Table.Td>
                <Table.Td data-testid="style-guide-table-actions">
                  <Group gap={4} justify="flex-end" wrap="nowrap">
                    <ActionIcon variant="subtle" size="xs" aria-label={`Editar ${row.acronym}`}>
                      <IconPencil size={16} />
                    </ActionIcon>
                    <ActionIcon
                      variant="subtle"
                      color="red"
                      size="xs"
                      aria-label={`Eliminar ${row.acronym}`}>
                      <IconTrash size={16} />
                    </ActionIcon>
                  </Group>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Paper>
  </Section>
)

const FeedbackSections = () => (
  <>
    <AlertsSection />
    <DialogsSection />
    <StatesSection />
    <TableSection />
  </>
)

export default FeedbackSections
