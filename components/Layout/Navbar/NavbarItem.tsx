import React, { useCallback } from 'react'
import { Box, Flex, Text } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'

import CustomLink from '@/components/Common/CustomLink/CustomLink'
import Theme from 'src/app/theme'
import useSidebarStore from '../useSidebarStore'

interface NavbarItemProps {
  text: string
  textSecondLine?: string
  link?: string
  icon?: React.JSX.Element
  small?: boolean
  background?: string
  onClick?: () => void
}

const NavbarItem = ({
  text,
  textSecondLine,
  link,
  icon,
  small = false,
  background = 'var(--mantine-color-gray-light)',
  onClick,
}: NavbarItemProps) => {
  const isMobile = useMediaQuery(`(max-width: ${Theme.breakpoints?.lg})`)
  const toggle = useSidebarStore((state) => state.toggle)

  const handleClick = () => {
    if (isMobile) {
      toggle()
    }
    if (onClick) {
      onClick()
    }
  }

  const truncateTextStyle = {
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    display: 'block',
  }

  const itemContent = useCallback(
    () => (
      <Flex
        mih={small ? 45 : 60}
        py="var(--ut-nav-item-py)"
        bg={background}
        pl={20}
        onClick={handleClick}
        align="center"
        gap={20}
        role="button"
        tabIndex={0}>
        <Box style={{ flexShrink: 0 }}>{icon && icon}</Box>
        <Box style={{ flex: 1, minWidth: 0 }}>
          <Text style={truncateTextStyle}>{text}</Text>
          {textSecondLine && (
            <Text size="sm" style={truncateTextStyle}>
              {textSecondLine}
            </Text>
          )}
        </Box>
      </Flex>
    ),
    [text, textSecondLine, icon, small, isMobile]
  )

  return link ? <CustomLink link={link} content={itemContent()} /> : itemContent()
}

export default NavbarItem
