'use client'
import React, { use } from 'react';
import UserDetails from '@/components/User/UserDetails'

interface UserDetailsParams {
  // Route params are always strings
  params: Promise<{ id: string }>
}

const UserDetailsPage = (props: UserDetailsParams) => {
  const params = use(props.params);
  return <UserDetails id={Number(params.id)} />
}

export default UserDetailsPage
