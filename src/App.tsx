import { useState } from 'react'
import './App.css'
import { ethers } from 'ethers'

// Proper SDK imports 
import { 
  SyncAgent,
  makeRiverConfig,
  makeSignerContext
} from '@towns-protocol/sdk'




// Type declaration for window.ethereum
declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>
    }
  }
}

interface Space {
  spaceId: string
  name: string
  channelIds: string[]
  defaultChannelId: string
  isInitialized?: boolean
}

interface Message {
  eventId: string
  authorId: string
  content: string
  timestamp: Date
}





function App() {
  // Core state - using proper types from knowledge base
  const [syncAgent, setSyncAgent] = useState<SyncAgent | null>(null)
  const [signer, setSigner] = useState<ethers.Signer | null>(null)
  const [isConnecting, setIsConnecting] = useState(false)
  
  // Spaces and messaging
  const [mySpaces, setMySpaces] = useState<Space[]>([])
  const [selectedSpace, setSelectedSpace] = useState<Space | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [messageInput, setMessageInput] = useState('')
  
  // UI state
  const [newSpaceName, setNewSpaceName] = useState('My Community')
  const [joinSpaceId, setJoinSpaceId] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  


  // Connect wallet and initialize SyncAgent following knowledge base pattern
  const connectWallet = async () => {
    if (isConnecting) return
    
    setIsConnecting(true)
    try {
      if (!window.ethereum) {
        throw new Error('MetaMask not found')
      }

      await window.ethereum.request({ method: 'eth_requestAccounts' })
      
      const provider = new ethers.providers.Web3Provider(window.ethereum)
      const walletSigner = provider.getSigner()
      
      setSigner(walletSigner)

      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: '0x14a34' }],
      })

      const riverConfig = makeRiverConfig('gamma')
      const delegateWallet = ethers.Wallet.createRandom()
      const signerContext = await makeSignerContext(walletSigner, delegateWallet)

      const agent = new SyncAgent({
        context: signerContext,
        riverConfig: riverConfig,
        baseProvider: provider
      })

      await agent.start()
      setSyncAgent(agent)
      
      await loadUserSpaces(agent)
      
    } catch (error) {
      console.error('Connection error:', error)
    } finally {
      setIsConnecting(false)
    }
  }

  
      
  


  // Load user's spaces using proper observable pattern from knowledge base
  const loadUserSpaces = async (agent: SyncAgent) => {
    try {
      const spacesObservable = agent.observables.spaces
      const membershipsObservable = agent.observables.userMemberships
      
      // Function to update spaces based on both observables
      const updateUserSpaces = () => {
        const spacesModel = spacesObservable.value
        const membershipsModel = membershipsObservable.value
        
        const spacesData = spacesModel.data
        const membershipsData = membershipsModel.data
        
        if (spacesData?.spaceIds && membershipsData?.memberships) {
          // Only include spaces where user is actually a member
          const userSpaces = spacesData.spaceIds
            .filter((spaceId: string) => {
              // Check if user has membership in this space
              return membershipsData.memberships[spaceId]
            })
            .map((spaceId: string) => {
              const space = agent.spaces.getSpace(spaceId)
              const spaceModel = space.value
              const spaceData = spaceModel.data
              
              const channelIds = spaceData?.channelIds || []
              const defaultChannelId = channelIds[0] || ''
              
              if (!spaceData?.initialized || channelIds.length === 0) {
                                 try {
                   space.getDefaultChannel()
                 } catch {
                  // Silently handle initialization errors
                }
              }
              
              const spaceInfo = {
                spaceId,
                name: spaceData?.metadata?.name || `Space ${spaceId.slice(0, 8)}...`,
                channelIds,
                defaultChannelId, // This MUST be a channel ID, not space ID!
                isInitialized: spaceData?.initialized || false
              }
              
              return spaceInfo
            })
          
          setMySpaces(userSpaces)
          
          const loadingSpaces = userSpaces.filter(space => space.channelIds.length === 0)
          if (loadingSpaces.length > 0) {
            setTimeout(() => {
              loadUserSpaces(agent)
            }, 3000)
          }
          
          if (userSpaces.length > 0 && !selectedSpace) {
            const readySpace = userSpaces.find(space => space.channelIds.length > 0) || userSpaces[0]
            selectSpace(readySpace, agent)
          } else if (userSpaces.length === 0) {
            setSelectedSpace(null)
            setMessages([])
          }
        }
      }
      
      // Subscribe to both observables
      spacesObservable.subscribe(updateUserSpaces, { fireImediately: true })
      membershipsObservable.subscribe(updateUserSpaces, { fireImediately: true })
      
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      console.error('Failed to load spaces:', message)
    }
  }

  // Create new space using proper SDK pattern from knowledge base
  const createSpace = async () => {
    if (!syncAgent || !signer || !newSpaceName.trim()) return
    
    setIsLoading(true)
    try {
      await syncAgent.spaces.createSpace(
        {
          spaceName: newSpaceName,
          channelName: 'general',
          shortDescription: 'Created with Towns SDK Playground',
          longDescription: 'A space for testing the Towns Protocol'
        },
        signer
      )

      setNewSpaceName('My Community')
      
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      console.error('Space creation failed:', message)
    } finally {
      setIsLoading(false)
    }
  }

  // Join existing space using proper pattern from knowledge base
  const joinSpace = async () => {
    if (!syncAgent || !signer || !joinSpaceId.trim()) return
    
    setIsLoading(true)
    try {
      const space = syncAgent.spaces.getSpace(joinSpaceId)
      await space.join(signer)
      
      setJoinSpaceId('')
      
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      console.error('Join failed:', message)
    } finally {
      setIsLoading(false)
    }
  }

  // Select a space and load its messages using proper pattern
  const selectSpace = async (space: Space, agent = syncAgent) => {
    if (!agent) return
    
    try {
      setSelectedSpace(space)
      
      if (space.channelIds.length > 0 || space.defaultChannelId) {
        const spaceInstance = agent.spaces.getSpace(space.spaceId)
        
        try {
          const defaultChannel = spaceInstance.getDefaultChannel()
          const timeline = defaultChannel.timeline
          
          timeline.events.subscribe((events) => {
            // Process timeline events - filter for actual user messages only
            const channelMessages = events
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              .filter((event: any) => {
                const eventKind = event.content?.kind || '';
                const isSystemEvent = [
                  'm.inception',
                  'm.stream_membership', 
                  'm.miniblockheader'
                ].includes(eventKind);
                
                const hasMessageContent = 
                  event.payload?.body || 
                  event.content?.content?.body || 
                  event.content?.body ||
                  (typeof event.content === 'string' && event.content.trim().length > 0);
                
                return !isSystemEvent && hasMessageContent;
              })
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              .map((event: any, index: number) => {
                let messageContent = 
                  event.payload?.body || 
                  event.content?.content?.body || 
                  event.content?.body ||
                  (typeof event.content === 'string' ? event.content : null) ||
                  event.message ||
                  event.body ||
                  null;
                
                if (event.content?.kind === 'm.channel.encrypted') {
                  messageContent = '🔒 Encrypted message (decryption not implemented yet)';
                }
                
                if (!messageContent) {
                  return null;
                }
                
                let authorId = 'unknown';
                
                const possibleAuthor = 
                  event.authorId || 
                  event.creatorUserId || 
                  event.userId || 
                  event.sender || 
                  event.from;
                
                if (possibleAuthor) {
                  if (typeof possibleAuthor === 'string') {
                    authorId = possibleAuthor;
                  } else if (typeof possibleAuthor === 'object') {
                    authorId = possibleAuthor.address || 
                              possibleAuthor.id || 
                              possibleAuthor.userId || 
                              possibleAuthor.toString();
                  }
                }
                
                const timestamp = 
                  event.createdAtTime || 
                  event.timestamp || 
                  event.localId || 
                  Date.now();
                
                return {
                  eventId: event.eventId || event.id || `msg-${index}-${Date.now()}`,
                  authorId: authorId,
                  content: messageContent,
                  timestamp: new Date(timestamp)
                };
              })
              .filter((message): message is NonNullable<typeof message> => message !== null)
              .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())
            
            setMessages(channelMessages)
          }, { fireImediately: true })
          
        } catch (error) {
          console.error('Timeline subscription error:', error)
          setMessages([])
        }
      } else {
        setMessages([])
      }
      
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      console.error('Failed to select space:', message)
    }
  }

  // Send message using proper SDK pattern from knowledge base
  const sendMessage = async () => {
    if (!syncAgent || !selectedSpace || !messageInput.trim()) return
    
    try {
      const spaceInstance = syncAgent.spaces.getSpace(selectedSpace.spaceId)
      const defaultChannel = spaceInstance.getDefaultChannel()
      await defaultChannel.sendMessage(messageInput)
      
      setMessageInput('')
      
    } catch (error) {
      console.error('Send message error:', error)
    }
  }

  return (
    <div style={{ 
      height: '100vh',
      background: 'linear-gradient(135deg, #0f0f23 0%, #1a1a2e 50%, #16213e 100%)',
      color: '#f8fafc',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden'
    }}>
      
      {/* Top Header */}
      <div style={{
        background: 'rgba(15, 23, 42, 0.95)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(148, 163, 184, 0.1)',
        padding: '16px 32px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexShrink: 0,
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '18px',
            boxShadow: '0 4px 14px 0 rgba(59, 130, 246, 0.3)'
          }}>
            💬
          </div>
          <h1 style={{ 
            fontSize: '20px',
            fontWeight: '700',
            margin: '0',
            color: '#f8fafc',
            letterSpacing: '-0.025em'
          }}>
            Crisvond Message Me
          </h1>
          </div>
          
          {syncAgent && (
            <>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 16px',
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                borderRadius: '20px',
                fontSize: '12px',
                fontWeight: '600',
                boxShadow: '0 2px 8px 0 rgba(16, 185, 129, 0.3)'
              }}>
                <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#34d399' }}></div>
                Connected
              </div>
              

            </>
          )}
      </div>

      {!syncAgent ? (
        /* Connection Screen */
        <div style={{ 
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '40px'
        }}>
          <div style={{
            background: 'rgba(30, 41, 59, 0.95)',
            backdropFilter: 'blur(16px)',
            padding: '48px',
            borderRadius: '24px',
            border: '1px solid rgba(148, 163, 184, 0.2)',
            textAlign: 'center',
            maxWidth: '480px',
            width: '100%',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.4)'
          }}>
            <div style={{
              width: '80px',
              height: '80px',
              borderRadius: '20px',
              background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '32px',
              margin: '0 auto 32px',
              boxShadow: '0 8px 32px 0 rgba(59, 130, 246, 0.4)'
            }}>
              🔌
            </div>
            <h2 style={{ 
              color: '#f8fafc', 
              margin: '0 0 12px 0', 
              fontSize: '24px',
              fontWeight: '700',
              letterSpacing: '-0.025em'
            }}>
              Connect Your Wallet
            </h2>
            <p style={{ 
              color: '#94a3b8', 
              margin: '0 0 40px 0', 
              fontSize: '16px',
              lineHeight: '1.6'
            }}>
              Connect your MetaMask wallet to start secure messaging on Towns Protocol
            </p>
            <button 
              onClick={connectWallet}
              disabled={isConnecting}
              style={{ 
                width: '100%',
                padding: '16px 24px', 
                background: isConnecting ? 'rgba(71, 85, 105, 0.5)' : 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                color: 'white', 
                border: 'none', 
                borderRadius: '16px', 
                cursor: isConnecting ? 'not-allowed' : 'pointer',
                fontSize: '16px',
                fontWeight: '600',
                transition: 'all 0.3s ease',
                boxShadow: isConnecting ? 'none' : '0 8px 25px 0 rgba(59, 130, 246, 0.4)',
                transform: isConnecting ? 'none' : 'translateY(-2px)'
              }}
              onMouseEnter={(e) => {
                if (!isConnecting) {
                  const target = e.target as HTMLButtonElement
                  target.style.transform = 'translateY(-4px)'
                  target.style.boxShadow = '0 12px 35px 0 rgba(59, 130, 246, 0.5)'
                }
              }}
              onMouseLeave={(e) => {
                if (!isConnecting) {
                  const target = e.target as HTMLButtonElement
                  target.style.transform = 'translateY(-2px)'
                  target.style.boxShadow = '0 8px 25px 0 rgba(59, 130, 246, 0.4)'
                }
              }}
            >
              {isConnecting ? '⏳ Connecting...' : '🚀 Connect MetaMask'}
            </button>
          </div>
        </div>
      ) : (
        /* Main App Interface */
        <div style={{ 
          flex: 1,
          display: 'flex',
          overflow: 'hidden'
        }}>
          
          {/* Left Sidebar - Create & Join */}
          <div style={{
            width: '320px',
            background: 'rgba(30, 41, 59, 0.95)',
            backdropFilter: 'blur(12px)',
            borderRight: '1px solid rgba(148, 163, 184, 0.1)',
            display: 'flex',
            flexDirection: 'column',
            flexShrink: 0
          }}>
            
            {/* Create & Join Space Sections */}
            <div style={{ 
              padding: '24px',
              flex: 1,
              overflow: 'auto'
            }}>
              <div style={{ 
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                padding: '20px',
                borderRadius: '16px',
                marginBottom: '20px',
                boxShadow: '0 8px 25px 0 rgba(16, 185, 129, 0.3)'
              }}>
                <h3 style={{ 
                  color: 'white', 
                  margin: '0 0 16px 0', 
                  fontSize: '16px',
                  fontWeight: '700',
                  letterSpacing: '-0.025em'
                }}>
                  ✨ Create New Space
                </h3>
                <input 
                  type="text" 
                  value={newSpaceName} 
                  onChange={(e) => setNewSpaceName(e.target.value)}
                  style={{ 
                    width: '100%', 
                    padding: '12px 16px', 
                    marginBottom: '16px', 
                    border: 'none',
                    borderRadius: '12px',
                    background: 'rgba(255, 255, 255, 0.2)',
                    backdropFilter: 'blur(8px)',
                    color: 'white',
                    fontSize: '14px',
                    outline: 'none',
                    transition: 'all 0.2s ease',
                    boxSizing: 'border-box'
                  }}
                  placeholder="Enter space name..."
                  onFocus={(e) => {
                    const target = e.target as HTMLInputElement
                    target.style.background = 'rgba(255, 255, 255, 0.25)'
                    target.style.transform = 'scale(1.02)'
                  }}
                  onBlur={(e) => {
                    const target = e.target as HTMLInputElement
                    target.style.background = 'rgba(255, 255, 255, 0.2)'
                    target.style.transform = 'scale(1)'
                  }}
                />
                <button 
                  onClick={createSpace}
                  disabled={isLoading || !newSpaceName.trim()}
                  style={{ 
                    width: '100%',
                    padding: '12px 16px', 
                    background: (isLoading || !newSpaceName.trim()) ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.2)', 
                    color: 'white', 
                    border: '1px solid rgba(255, 255, 255, 0.3)', 
                    borderRadius: '12px', 
                    cursor: (isLoading || !newSpaceName.trim()) ? 'not-allowed' : 'pointer',
                    fontSize: '14px',
                    fontWeight: '600',
                    opacity: (isLoading || !newSpaceName.trim()) ? 0.5 : 1,
                    transition: 'all 0.2s ease',
                    backdropFilter: 'blur(8px)',
                    boxSizing: 'border-box'
                  }}
                  onMouseEnter={(e) => {
                    if (!isLoading && newSpaceName.trim()) {
                      const target = e.target as HTMLButtonElement
                      target.style.background = 'rgba(255, 255, 255, 0.25)'
                      target.style.transform = 'translateY(-1px)'
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isLoading && newSpaceName.trim()) {
                      const target = e.target as HTMLButtonElement
                      target.style.background = 'rgba(255, 255, 255, 0.2)'
                      target.style.transform = 'translateY(0)'
                    }
                  }}
                >
                  {isLoading ? '⏳ Creating...' : '🚀 Create'}
                </button>
              </div>

              {/* Join Space Section */}
              <div style={{ 
                background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                padding: '20px',
                borderRadius: '16px',
                boxShadow: '0 8px 25px 0 rgba(59, 130, 246, 0.3)'
              }}>
                <h3 style={{ 
                  color: 'white', 
                  margin: '0 0 12px 0', 
                  fontSize: '14px',
                  fontWeight: '600'
                }}>
                  🔗 Join Space
                </h3>
                <input 
                  type="text" 
                  value={joinSpaceId} 
                  onChange={(e) => setJoinSpaceId(e.target.value)}
                  style={{ 
                    width: '100%', 
                    padding: '12px 16px', 
                    marginBottom: '16px', 
                    border: 'none',
                    borderRadius: '12px',
                    background: 'rgba(255, 255, 255, 0.2)',
                    backdropFilter: 'blur(8px)',
                    color: 'white',
                    fontSize: '14px',
                    outline: 'none',
                    transition: 'all 0.2s ease',
                    boxSizing: 'border-box'
                  }}
                  placeholder="Paste space ID..."
                />
                <button 
                  onClick={joinSpace}
                  disabled={isLoading || !joinSpaceId.trim()}
                  style={{ 
                    width: '100%',
                    padding: '12px 16px', 
                    background: (isLoading || !joinSpaceId.trim()) ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.2)', 
                    color: 'white', 
                    border: '1px solid rgba(255, 255, 255, 0.3)', 
                    borderRadius: '12px', 
                    cursor: (isLoading || !joinSpaceId.trim()) ? 'not-allowed' : 'pointer',
                    fontSize: '14px',
                    fontWeight: '600',
                    opacity: (isLoading || !joinSpaceId.trim()) ? 0.5 : 1,
                    transition: 'all 0.2s ease',
                    backdropFilter: 'blur(8px)',
                    boxSizing: 'border-box'
                  }}
                >
                  {isLoading ? '⏳ Joining...' : '🔗 Join'}
                </button>
              </div>
            </div>




          </div>

          {/* Main Chat Area */}
          <div style={{ 
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}>
            {selectedSpace ? (
              <>
                {/* Chat Header */}
                <div style={{ 
                  background: 'rgba(30, 41, 59, 0.95)',
                  backdropFilter: 'blur(12px)',
                  borderBottom: '1px solid rgba(148, 163, 184, 0.1)',
                  padding: '20px 32px',
                  flexShrink: 0,
                  boxShadow: '0 2px 8px 0 rgba(0, 0, 0, 0.1)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '12px',
                      background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '20px',
                      boxShadow: '0 4px 14px 0 rgba(245, 158, 11, 0.4)'
                    }}>
                      💬
                    </div>
                    <div>
                      <h2 style={{ 
                        color: '#f8fafc', 
                        margin: '0', 
                        fontSize: '20px',
                        fontWeight: '700',
                        letterSpacing: '-0.025em'
                      }}>
                        {selectedSpace.name}
                      </h2>
                      <p style={{ 
                        color: '#94a3b8', 
                        margin: '4px 0 0 0', 
                        fontSize: '14px'
                      }}>
                        #{selectedSpace.channelIds.length > 0 ? 'general' : 'loading'} • {selectedSpace.channelIds.length} channels
                      </p>
                    </div>
                  </div>
                </div>

                {/* Messages Area */}
                <div style={{ 
                  flex: 1,
                  padding: '24px',
                  overflow: 'auto',
                  background: 'transparent'
                }}>
                  {messages.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      {messages.map((message) => (
                        <div key={message.eventId} style={{ 
                          background: 'rgba(51, 65, 85, 0.6)',
                          backdropFilter: 'blur(12px)',
                          border: '1px solid rgba(148, 163, 184, 0.2)',
                          borderRadius: '16px',
                          padding: '16px',
                          boxShadow: '0 4px 12px 0 rgba(0, 0, 0, 0.1)',
                          transition: 'all 0.2s ease'
                        }}>
                          <div style={{ 
                            display: 'flex', 
                            alignItems: 'center', 
                            gap: '8px',
                            marginBottom: '6px'
                          }}>
                            <div style={{
                              width: '20px',
                              height: '20px',
                              borderRadius: '6px',
                              background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                              fontSize: '10px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              boxShadow: '0 2px 8px 0 rgba(59, 130, 246, 0.3)'
                            }}>
                              👤
                            </div>
                            <span style={{ fontSize: '12px', color: '#94a3b8', fontWeight: '600' }}>
                              {(() => {
                                const authorDisplay = String(message.authorId);
                                if (authorDisplay.startsWith('0x')) {
                                  return authorDisplay.slice(0, 8) + '...';
                                }
                                if (authorDisplay.includes('[object')) {
                                  return 'User';
                                }
                                if (authorDisplay.length > 12) {
                                  return authorDisplay.slice(0, 12) + '...';
                                }
                                return authorDisplay;
                              })()}
                            </span>
                            <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                              {message.timestamp.toLocaleTimeString()}
                            </span>
                          </div>
                          <div style={{ 
                            color: '#f8fafc',
                            fontSize: '14px',
                            lineHeight: '1.5',
                            wordWrap: 'break-word'
                          }}>
                            {typeof message.content === 'string' ? message.content : JSON.stringify(message.content)}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ 
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      height: '100%',
                      textAlign: 'center',
                      color: '#94a3b8',
                      fontSize: '16px'
                    }}>
                      <div>
                        <div style={{ fontSize: '48px', marginBottom: '16px' }}>💬</div>
                        <div style={{ fontWeight: '500' }}>No messages yet. Be the first to say hello!</div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Message Input */}
                <div style={{ 
                  background: 'rgba(30, 41, 59, 0.95)',
                  backdropFilter: 'blur(12px)',
                  borderTop: '1px solid rgba(148, 163, 184, 0.1)',
                  padding: '20px 24px',
                  flexShrink: 0,
                  boxShadow: '0 -2px 8px 0 rgba(0, 0, 0, 0.1)'
                }}>
                  <div style={{ display: 'flex', gap: '16px' }}>
                    <input 
                      type="text" 
                      value={messageInput} 
                      onChange={(e) => setMessageInput(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && messageInput.trim() && sendMessage()}
                      style={{ 
                        flex: 1, 
                        padding: '14px 18px', 
                        background: 'rgba(51, 65, 85, 0.6)',
                        backdropFilter: 'blur(8px)',
                        border: '1px solid rgba(148, 163, 184, 0.2)',
                        borderRadius: '16px',
                        color: '#f8fafc',
                        fontSize: '15px',
                        outline: 'none',
                        transition: 'all 0.2s ease'
                      }}
                      placeholder={`Message #${selectedSpace.channelIds.length > 0 ? 'general' : 'loading'}...`}
                      onFocus={(e) => {
                        const target = e.target as HTMLInputElement
                        target.style.border = '1px solid rgba(59, 130, 246, 0.5)'
                        target.style.boxShadow = '0 0 0 3px rgba(59, 130, 246, 0.1)'
                      }}
                      onBlur={(e) => {
                        const target = e.target as HTMLInputElement
                        target.style.border = '1px solid rgba(148, 163, 184, 0.2)'
                        target.style.boxShadow = 'none'
                      }}
                    />
                    <button 
                      onClick={sendMessage}
                      disabled={!messageInput.trim()}
                      style={{ 
                        padding: '14px 20px', 
                        background: messageInput.trim() ? 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)' : 'rgba(71, 85, 105, 0.5)',
                        color: messageInput.trim() ? 'white' : '#94a3b8',
                        border: 'none', 
                        borderRadius: '16px', 
                        cursor: messageInput.trim() ? 'pointer' : 'not-allowed',
                        fontSize: '14px',
                        fontWeight: '600',
                        transition: 'all 0.3s ease',
                        boxShadow: messageInput.trim() ? '0 4px 14px 0 rgba(59, 130, 246, 0.4)' : 'none',
                        transform: messageInput.trim() ? 'translateY(-1px)' : 'none'
                      }}
                      onMouseEnter={(e) => {
                        if (messageInput.trim()) {
                          const target = e.target as HTMLButtonElement
                          target.style.transform = 'translateY(-2px)'
                          target.style.boxShadow = '0 6px 20px 0 rgba(59, 130, 246, 0.5)'
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (messageInput.trim()) {
                          const target = e.target as HTMLButtonElement
                          target.style.transform = 'translateY(-1px)'
                          target.style.boxShadow = '0 4px 14px 0 rgba(59, 130, 246, 0.4)'
                        }
                      }}
                    >
                      📤 Send
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div style={{ 
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                color: '#94a3b8',
                fontSize: '16px'
              }}>
                <div>
                  <div style={{ fontSize: '64px', marginBottom: '20px' }}>🏠</div>
                  <div style={{ marginBottom: '12px', fontSize: '20px', fontWeight: '600', color: '#f8fafc' }}>
                    Select a space to start chatting
                  </div>
                  <div style={{ fontWeight: '500' }}>
                    Choose a space from the sidebar or create a new one
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Sidebar - My Spaces */}
          <div style={{
            width: '320px',
            background: 'rgba(30, 41, 59, 0.95)',
            backdropFilter: 'blur(12px)',
            borderLeft: '1px solid rgba(148, 163, 184, 0.1)',
            display: 'flex',
            flexDirection: 'column',
            flexShrink: 0
          }}>
            <div style={{ 
              padding: '24px',
              flex: 1,
              overflow: 'auto'
            }}>
              <h3 style={{ 
                color: '#f8fafc', 
                margin: '0 0 20px 0', 
                fontSize: '18px',
                fontWeight: '700',
                letterSpacing: '-0.025em'
              }}>
                🏠 My Spaces ({mySpaces.length})
              </h3>
              
              {mySpaces.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {mySpaces.map((space) => (
                    <div
                      key={space.spaceId}
                      style={{
                        background: selectedSpace?.spaceId === space.spaceId 
                          ? 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)' 
                          : 'rgba(51, 65, 85, 0.6)',
                        backdropFilter: 'blur(8px)',
                        border: selectedSpace?.spaceId === space.spaceId 
                          ? '1px solid rgba(59, 130, 246, 0.5)' 
                          : '1px solid rgba(148, 163, 184, 0.2)',
                        borderRadius: '16px',
                        overflow: 'hidden',
                        transition: 'all 0.3s ease',
                        boxShadow: selectedSpace?.spaceId === space.spaceId 
                          ? '0 8px 25px 0 rgba(59, 130, 246, 0.3)' 
                          : '0 4px 12px 0 rgba(0, 0, 0, 0.1)'
                      }}
                    >
                      <button
                        onClick={() => selectSpace(space)}
                        style={{
                          width: '100%',
                          padding: '18px',
                          background: 'transparent',
                          color: selectedSpace?.spaceId === space.spaceId ? 'white' : '#f8fafc',
                          border: 'none',
                          textAlign: 'left',
                          cursor: 'pointer',
                          fontSize: '15px'
                        }}
                      >
                        <div style={{ fontWeight: '600', marginBottom: '8px', letterSpacing: '-0.025em' }}>
                          {space.name}
                        </div>
                        <div style={{ fontSize: '13px', opacity: 0.8 }}>
                          {space.channelIds.length === 0 ? '⏳ Loading...' : `${space.channelIds.length} channels`}
                        </div>
                      </button>
                      <div style={{
                        padding: '14px 18px',
                        borderTop: '1px solid rgba(148, 163, 184, 0.2)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        background: 'rgba(0,0,0,0.2)'
                      }}>
                        <span style={{ fontSize: '12px', color: '#94a3b8', fontFamily: 'monospace' }}>
                          {space.spaceId.slice(0, 8)}...
                        </span>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(space.spaceId)
                          }}
                          style={{
                            padding: '6px 10px',
                            fontSize: '11px',
                            background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease',
                            boxShadow: '0 2px 8px 0 rgba(59, 130, 246, 0.3)'
                          }}
                        >
                          📋 Copy
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ 
                  textAlign: 'center', 
                  color: '#94a3b8', 
                  fontSize: '15px',
                  fontStyle: 'italic',
                  padding: '40px 20px',
                  background: 'rgba(51, 65, 85, 0.3)',
                  borderRadius: '16px',
                  border: '1px solid rgba(148, 163, 184, 0.1)'
                }}>
                  <div style={{ fontSize: '32px', marginBottom: '12px' }}>🏠</div>
                  <div>No spaces yet.</div>
                  <div style={{ fontSize: '13px', marginTop: '4px' }}>Create or join one from the left!</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

export default App
