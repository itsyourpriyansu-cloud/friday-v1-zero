# 24. Does the app need a voice assistant?

**Analysis, 24 December 2026. Nothing here is built.**

## The short answer

- **Not a talking assistant.** No for version 1.
- **Speaking instead of typing: yes, and it is already possible for ₹0.** The seller taps the microphone on their phone's own keyboard and speaks into our assistant's text box.
- **The best voice job is another one: turning buyers' voice notes into text.** Buyers in India send them. Today our app only says "Voice note. Open Instagram to see it". Build this after real Instagram and WhatsApp work.
- **For that job, start with Amazon Transcribe.** It is pay-as-you-go and runs in Mumbai. Move to the open model from AI4Bharat when the bill passes about ₹3,000 a month.

## What voice could do

| Job | Example | Worth it? |
|---|---|---|
| **A. Speak to the seller's assistant** | Hands full of dough: "Close Sunday" | Yes, free with the phone keyboard |
| **B. Read buyers' voice notes** | A 20-second note in Telugu becomes text, and a reply is prepared | **Yes. The best one** |
| **C. The assistant talks back** | "You have four orders today" | Not now. Reading is faster, and shops are noisy |
| **D. AI answers phone calls** | A caller books a visit | No. Costly, risky, and buyers mostly write |
| **E. AI calls buyers to remind them** | "Your balance is due" | **No.** People hate it, and telecom rules on calls are strict |

## How it works with what we have

Voice is **only another way in**. The brain and the safety rules stay the same.

```
Seller speaks                    Buyer sends a voice note
     |                                   |
Phone keyboard types it          Saved as a private file
     |                                   |
     |                           Worker: sound to text
     |                                   |
Seller's assistant               Our AI picks the topic
     |                                   |
Shows the change                 Prepares a reply from shop facts
     |                                   |
Seller taps "Yes, do it"         Seller hears or reads it, taps Send
```

**Rules**

1. A voice never moves money, sends or cancels by itself. The seller always taps.
2. Prices and dates heard in a voice are shown in big text before saving. "Fifteen" and "fifty" sound alike.
3. The seller can always play the original note beside the text.
4. If the text is unsure, no reply is prepared. It goes to "Needs you", as voice notes do today.
5. Voice from WhatsApp, Instagram or Facebook never trains our shared model ([21](21-one-inbox-and-order-engine.md)).
6. Voice files get the same privacy and deletion rules as photos.

## Amazon or open source?

| | Phone's own keyboard | Amazon Transcribe | Amazon Nova Sonic | AI4Bharat IndicConformer |
|---|---|---|---|---|
| What it is | Speaks into any text box | Sound to text | Live talking AI | Open model, sound to text |
| Hindi | Usually yes | [Yes](https://docs.aws.amazon.com/transcribe/latest/dg/supported-languages.html) | [Yes](https://docs.aws.amazon.com/nova/latest/nova2-userguide/sonic-language-support.html) | Yes |
| Telugu | Usually yes | Recorded files only, not live | **Not listed** | [Yes, 22 Indian languages](https://huggingface.co/ai4bharat/indic-conformer-600m-multilingual) |
| In Mumbai | On the phone | Yes | **Not in the Mumbai price list** | Our own server |
| Price | ₹0 | $0.006 a minute, about **₹0.56** | $3.63 and $14.52 for a million pieces of sound in and out, Tokyo | ₹0 a minute, but it needs a bigger server |
| Good for | Job A | Job B, at the start | Jobs C and D, which we skip | Job B, when busy |

Prices are from Amazon's public price list today, at ₹93 to the dollar, before 18% GST.

**About the open model:** its licence (MIT) allows business use. A [2026 student study](https://aclanthology.org/2026.aacl-srw.38.pdf) found it made the fewest mistakes of the systems it compared, on four Indian languages. **Telugu was not one of them.** It needs about 0.6 GB in a [smaller version made by someone else](https://huggingface.co/yashwork-byte/indic-conformer-600m-int8-onnx). I found no speed test on a normal server, so we must measure it.

## What it costs

A busy shop with 300 voice notes a month, 20 seconds each, is 100 minutes.

| Shops | Minutes a month | Amazon, with GST |
|---:|---:|---:|
| 1 | 100 | ₹66 |
| 15 | 1,500 | ₹990 |
| 50 | 5,000 | ₹3,300 |

- That is for **busy** shops. Most send far less.
- At 15 busy shops it would use your whole ₹1,000 a month. So voice notes should be in the paid plan, with a limit such as 60 minutes.
- Around 50 busy shops, our own server becomes cheaper.

## The order of work

| Step | What | Cost | When |
|---|---|---:|---|
| 1 | Try the keyboard microphone in **More, Assistant**, in English | ₹0 | Today, on your phone's browser when we put the demo online |
| 2 | Teach the seller's assistant Hindi and Telugu words | ₹0 | After real sellers try English |
| 3 | Save and play voice notes in our chat. Then voice to text, on 100 real notes with permission. Compare Amazon and AI4Bharat | under ₹100 | After real Instagram works |
| 4 | Turn it on for paid shops, with a monthly limit | See above | If 9 of 10 notes are understood |
| 5 | Move to the open model | A bigger server | Above about ₹3,000 a month |

**A catch in step 1:** the assistant understands typed English commands today. If the keyboard writes Hindi, it will not follow yet. That is step 2.

## What would change my mind

- Sellers in the first 20 talks say typing is their real problem.
- More than 1 in 5 buyer messages are voice notes. Then step 3 moves up.
- Amazon offers its live talking model in Mumbai with Telugu.
