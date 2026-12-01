import { 
  collection, 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  addDoc,
  serverTimestamp 
} from 'firebase/firestore';
import { db, authReady } from './firebase';

export interface PendingRegistration {
  id: string;
  placa: string;      // Agora a placa é a "senha"
  veiculoTipo: number; // Tipo pré-definido no POS
  concluido: boolean;
}

const logAction = async (
  acao: 'CREATE' | 'UPDATE' | 'DELETE',
  entidade: string,
  entidadeId: string,
  resumo: string,
  isDemo: boolean = false
) => {
  try {
    const collName = isDemo ? 'auditoria_demo' : 'auditoria';
    await addDoc(collection(db, collName), {
      timestamp: Date.now(),
      app: 'autoatendimento',
      usuarioEmail: 'Auto Cadastro',
      acao,
      entidade,
      entidadeId,
      resumo,
      userAgent: navigator.userAgent,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
    });
  } catch (e) {
    console.error("Audit log error:", e);
  }
};

export const getPendingRegistration = async (id: string, isDemo: boolean = false) => {
  await authReady;
  const collectionName = isDemo ? 'pendentes_registro_demo' : 'pendentes_registro';
  const d = await getDoc(doc(db, collectionName, id.toUpperCase()));
  if (!d.exists()) return null;
  return { id: d.id, ...d.data() } as PendingRegistration;
};

export const getGlobalConfig = async (isDemo: boolean = false) => {
  await authReady;
  const suffix = isDemo ? '_demo' : '';
  const d = await getDoc(doc(db, `configuracoes${suffix}`, 'global'));
  if (!d.exists()) return null;
  return d.data() as { nome: string; endereco: string; telefone: string; horario: string };
};

export const completeRegistration = async (tokenId: string, data: any, isDemo: boolean = false) => {
  const suffix = isDemo ? '_demo' : '';
  const mensalistaCol = 'mensalistas' + suffix;
  const tokenCol = 'pendentes_registro' + suffix;

  // 1. Create mensalista
  const mensalistaRef = doc(collection(db, mensalistaCol));
  const mensalistaId = mensalistaRef.id;
  
  const today = new Date();
  const todayISO = today.toISOString().split('T')[0];
  const todayLocale = todayISO.split('-').reverse().join('/');
  
  const finalData = {
    ...data,
    id: mensalistaId,
    pendingTokenId: tokenId.toUpperCase(), // Required for Firestore rule validation
    dataInicio: todayLocale,
    statusPagamento: 2, // Não Pago
    ultimaDataPagamento: "",
    dataCadastro: todayLocale,
    autoCadastro: true,
    createdAt: todayISO,
    updatedAt: today.toISOString(),
  };

  await setDoc(mensalistaRef, finalData);

  // 1.1 Log creation
  await logAction('CREATE', 'mensalista', mensalistaId, `Novo mensalista cadastrado via Auto Atendimento: ${finalData.nome} (${finalData.veiculos?.[0]?.placa})`, isDemo);

  // 2. Mark token as completed
  await updateDoc(doc(db, tokenCol, tokenId.toUpperCase()), {
    concluido: true,
    concluidoEm: serverTimestamp(),
    mensalistaId: mensalistaId
  });

  // 2.1 Log token completion
  await logAction('UPDATE', 'auto_atendimento', tokenId.toUpperCase(), `Token de auto-atendimento concluído pelo cliente: ${tokenId.toUpperCase()}`, isDemo);

  return finalData;
};
